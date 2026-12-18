use std::fmt;
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::Path;

use argon2::{Algorithm, Argon2, Params, Version};
use base64::engine::general_purpose::STANDARD as BASE64;
use base64::Engine;
use chacha20poly1305::aead::{Aead, KeyInit, Payload};
use chacha20poly1305::{XChaCha20Poly1305, XNonce};
use hkdf::Hkdf;
use hmac::{Hmac, Mac};
use serde::{Deserialize, Serialize};
use sha2::Sha256;
use zeroize::{Zeroize, ZeroizeOnDrop, Zeroizing};

use crate::paths::validate_profile_id;

pub const VAULT_SCHEMA_VERSION: u32 = 1;
pub const AVATAR_BLOB_VERSION: u32 = 1;
pub const MAX_AVATAR_BYTES: usize = 5 * 1024 * 1024;
pub const ARGON2_ALGORITHM_NAME: &str = "argon2id";
pub const ARGON2_MEMORY_KIB: u32 = 65_536;
pub const ARGON2_ITERATIONS: u32 = 3;
pub const ARGON2_PARALLELISM: u32 = 4;
pub const AEAD_ALGORITHM_NAME: &str = "xchacha20poly1305";

const SALT_LEN: usize = 16;
const NONCE_LEN: usize = 24;
const KEY_LEN: usize = 32;

const HKDF_INFO_SQLCIPHER_DB: &[u8] = b"sqlcipher-db:v1";
const HKDF_INFO_AVATAR_AEAD: &[u8] = b"avatar-aead:v1";
const HKDF_INFO_VAULT_META_MAC: &[u8] = b"vault-meta-mac:v1";

type HmacSha256 = Hmac<Sha256>;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct KdfParams {
    pub algorithm: String,
    pub memory_kib: u32,
    pub iterations: u32,
    pub parallelism: u32,
}

impl KdfParams {
    pub fn desktop_default() -> Self {
        Self {
            algorithm: ARGON2_ALGORITHM_NAME.to_string(),
            memory_kib: ARGON2_MEMORY_KIB,
            iterations: ARGON2_ITERATIONS,
            parallelism: ARGON2_PARALLELISM,
        }
    }

    pub fn validate(&self) -> Result<(), String> {
        if self.algorithm != ARGON2_ALGORITHM_NAME {
            return Err("Unsupported KDF algorithm in vault metadata".to_string());
        }
        if self.memory_kib < 16_384 || self.memory_kib > 1_048_576 {
            return Err("Invalid Argon2id memory parameter in vault metadata".to_string());
        }
        if self.iterations < 1 || self.iterations > 64 {
            return Err("Invalid Argon2id iteration count in vault metadata".to_string());
        }
        if self.parallelism < 1 || self.parallelism > 16 {
            return Err("Invalid Argon2id parallelism in vault metadata".to_string());
        }
        Ok(())
    }
}

#[derive(Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct WrappedKeySlot {
    pub salt_b64: String,
    pub aead: String,
    pub nonce_b64: String,
    pub wrapped_dek_b64: String,
}

impl fmt::Debug for WrappedKeySlot {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("WrappedKeySlot")
            .field("aead", &self.aead)
            .field("salt_b64", &"[REDACTED]")
            .field("nonce_b64", &"[REDACTED]")
            .field("wrapped_dek_b64", &"[REDACTED]")
            .finish()
    }
}

/// Authenticated metadata header stored in `profiles/<profile_id>/vault.meta.json`.
/// Never contains passwords, password hashes, plaintext DEKs, or recovery secrets.
#[derive(Clone, Serialize, Deserialize)]
pub struct VaultMetadata {
    pub schema_version: u32,
    pub profile_id: String,
    pub vault_epoch: u64,
    pub kdf: KdfParams,
    pub recovery_enabled: bool,
    pub password_slot: WrappedKeySlot,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub recovery_slot: Option<WrappedKeySlot>,
    pub meta_mac_b64: String,
}

impl fmt::Debug for VaultMetadata {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("VaultMetadata")
            .field("schema_version", &self.schema_version)
            .field("profile_id", &self.profile_id)
            .field("vault_epoch", &self.vault_epoch)
            .field("kdf", &self.kdf)
            .field("recovery_enabled", &self.recovery_enabled)
            .field("password_slot", &self.password_slot)
            .field("meta_mac_b64", &"[PRESENT]")
            .finish()
    }
}

#[derive(Zeroize, ZeroizeOnDrop)]
pub struct UnwrappedVaultMaterial {
    pub metadata: UnwrappedSummary,
    pub dek: Zeroizing<[u8; KEY_LEN]>,
}

#[derive(Debug, Clone, Zeroize)]
pub struct UnwrappedSummary {
    pub profile_id: String,
    pub vault_epoch: u64,
}

pub fn random_bytes<const N: usize>() -> Result<Zeroizing<[u8; N]>, String> {
    let mut buf = Zeroizing::new([0u8; N]);
    getrandom::fill(&mut *buf).map_err(|e| format!("CSPRNG entropy generation failed: {e}"))?;
    Ok(buf)
}

pub fn generate_profile_id() -> Result<String, String> {
    let raw = random_bytes::<8>()?;
    let mut id = String::from("prof_");
    for byte in raw.iter() {
        use std::fmt::Write;
        let _ = write!(&mut id, "{byte:02x}");
    }
    Ok(id)
}

pub fn derive_kek_argon2id(
    password: &str,
    salt: &[u8],
    kdf: &KdfParams,
) -> Result<Zeroizing<[u8; KEY_LEN]>, String> {
    kdf.validate()?;
    if salt.len() != SALT_LEN {
        return Err("Invalid Argon2id salt length".to_string());
    }
    if password.is_empty() {
        return Err("Password must not be empty".to_string());
    }

    let params = Params::new(
        kdf.memory_kib,
        kdf.iterations,
        kdf.parallelism,
        Some(KEY_LEN),
    )
    .map_err(|e| format!("Invalid Argon2id parameter set: {e}"))?;
    let argon2 = Argon2::new(Algorithm::Argon2id, Version::V0x13, params);

    let mut kek = Zeroizing::new([0u8; KEY_LEN]);
    argon2
        .hash_password_into(password.as_bytes(), salt, &mut *kek)
        .map_err(|e| format!("Argon2id key derivation failed: {e}"))?;
    Ok(kek)
}

fn hkdf_expand_subkey(dek: &[u8; KEY_LEN], info: &[u8]) -> Result<Zeroizing<[u8; KEY_LEN]>, String> {
    let hkdf = Hkdf::<Sha256>::new(None, dek);
    let mut okm = Zeroizing::new([0u8; KEY_LEN]);
    hkdf.expand(info, &mut *okm)
        .map_err(|e| format!("HKDF subkey expansion failed: {e}"))?;
    Ok(okm)
}

pub fn derive_k_db_hex(dek: &[u8; KEY_LEN]) -> Result<Zeroizing<String>, String> {
    let subkey = hkdf_expand_subkey(dek, HKDF_INFO_SQLCIPHER_DB)?;
    let mut hex = String::with_capacity(KEY_LEN * 2);
    for byte in subkey.iter() {
        use std::fmt::Write;
        let _ = write!(&mut hex, "{byte:02x}");
    }
    Ok(Zeroizing::new(hex))
}

#[allow(dead_code)]
pub fn derive_k_files(dek: &[u8; KEY_LEN]) -> Result<Zeroizing<[u8; KEY_LEN]>, String> {
    hkdf_expand_subkey(dek, HKDF_INFO_AVATAR_AEAD)
}

fn derive_k_meta(dek: &[u8; KEY_LEN]) -> Result<Zeroizing<[u8; KEY_LEN]>, String> {
    hkdf_expand_subkey(dek, HKDF_INFO_VAULT_META_MAC)
}

/// Deterministic compact JSON serialization bound as AEAD Associated Data (AAD).
pub fn build_canonical_aad(
    schema_version: u32,
    profile_id: &str,
    vault_epoch: u64,
    kdf: &KdfParams,
    recovery_enabled: bool,
    slot_type: &str,
    salt_b64: &str,
    aead: &str,
) -> Result<Vec<u8>, String> {
    serde_json::to_vec(&(
        schema_version,
        profile_id,
        vault_epoch,
        &kdf.algorithm,
        kdf.memory_kib,
        kdf.iterations,
        kdf.parallelism,
        recovery_enabled,
        slot_type,
        salt_b64,
        aead,
    ))
    .map_err(|e| format!("Failed serializing canonical AAD: {e}"))
}

fn canonical_slot_tuple(slot: &WrappedKeySlot) -> (&str, &str, &str, &str) {
    (
        &slot.salt_b64,
        &slot.aead,
        &slot.nonce_b64,
        &slot.wrapped_dek_b64,
    )
}

/// Deterministic compact JSON covering all security-critical `vault.meta.json` fields
/// (excluding `meta_mac_b64`) for HMAC-SHA256 verification.
fn build_canonical_metadata_mac_input(meta: &VaultMetadata) -> Result<Vec<u8>, String> {
    let pw = canonical_slot_tuple(&meta.password_slot);
    let rec = meta.recovery_slot.as_ref().map(canonical_slot_tuple);
    serde_json::to_vec(&(
        meta.schema_version,
        &meta.profile_id,
        meta.vault_epoch,
        &meta.kdf.algorithm,
        meta.kdf.memory_kib,
        meta.kdf.iterations,
        meta.kdf.parallelism,
        meta.recovery_enabled,
        pw,
        rec,
    ))
    .map_err(|e| format!("Failed serializing canonical vault metadata: {e}"))
}

fn compute_metadata_mac_b64(dek: &[u8; KEY_LEN], meta: &VaultMetadata) -> Result<String, String> {
    let k_meta = derive_k_meta(dek)?;
    let mac_input = build_canonical_metadata_mac_input(meta)?;
    let mut mac = <HmacSha256 as Mac>::new_from_slice(&*k_meta)
        .map_err(|e| format!("HMAC initialization failed: {e}"))?;
    mac.update(&mac_input);
    let tag = mac.finalize().into_bytes();
    Ok(BASE64.encode(tag))
}

fn verify_metadata_mac(dek: &[u8; KEY_LEN], meta: &VaultMetadata) -> Result<(), String> {
    let k_meta = derive_k_meta(dek)?;
    let mac_input = build_canonical_metadata_mac_input(meta)?;
    let provided_tag = BASE64
        .decode(&meta.meta_mac_b64)
        .map_err(|_| "Corrupted vault metadata MAC encoding".to_string())?;
    let mut mac = <HmacSha256 as Mac>::new_from_slice(&*k_meta)
        .map_err(|e| format!("HMAC initialization failed: {e}"))?;
    mac.update(&mac_input);
    mac.verify_slice(&provided_tag)
        .map_err(|_| "Vault metadata MAC verification failed (metadata tampered)".to_string())
}

/// Generates a new DEK, wraps it under an Argon2id-derived KEK, and authenticates
/// the full canonical metadata header with both XChaCha20-Poly1305 AAD and HMAC-SHA256.
pub fn create_vault_metadata(
    profile_id: &str,
    password: &str,
    kdf: KdfParams,
) -> Result<(VaultMetadata, Zeroizing<[u8; KEY_LEN]>), String> {
    validate_profile_id(profile_id)?;
    kdf.validate()?;
    if password.trim().len() < 8 {
        return Err("Profile password must be at least 8 characters".to_string());
    }

    let dek = random_bytes::<KEY_LEN>()?;
    let salt = random_bytes::<SALT_LEN>()?;
    let nonce_bytes = random_bytes::<NONCE_LEN>()?;
    let salt_b64 = BASE64.encode(&*salt);
    let nonce_b64 = BASE64.encode(&*nonce_bytes);

    let kek = derive_kek_argon2id(password, &*salt, &kdf)?;
    let aad = build_canonical_aad(
        VAULT_SCHEMA_VERSION,
        profile_id,
        1,
        &kdf,
        false,
        "password",
        &salt_b64,
        AEAD_ALGORITHM_NAME,
    )?;

    let cipher = XChaCha20Poly1305::new_from_slice(&*kek)
        .map_err(|e| format!("Failed initializing XChaCha20Poly1305: {e}"))?;
    let nonce = XNonce::from_slice(&*nonce_bytes);
    let wrapped_dek = cipher
        .encrypt(
            nonce,
            Payload {
                msg: dek.as_ref(),
                aad: &aad,
            },
        )
        .map_err(|e| format!("Failed wrapping DEK: {e}"))?;

    let mut metadata = VaultMetadata {
        schema_version: VAULT_SCHEMA_VERSION,
        profile_id: profile_id.to_string(),
        vault_epoch: 1,
        kdf,
        recovery_enabled: false,
        password_slot: WrappedKeySlot {
            salt_b64,
            aead: AEAD_ALGORITHM_NAME.to_string(),
            nonce_b64,
            wrapped_dek_b64: BASE64.encode(wrapped_dek),
        },
        recovery_slot: None,
        meta_mac_b64: String::new(),
    };
    metadata.meta_mac_b64 = compute_metadata_mac_b64(&dek, &metadata)?;
    Ok((metadata, dek))
}

/// Verifies metadata structure, unwraps DEK using Argon2id + XChaCha20-Poly1305 AAD,
/// and validates the keyed HMAC-SHA256 tag across canonical metadata fields.
pub fn unwrap_vault_metadata(
    meta: &VaultMetadata,
    expected_profile_id: &str,
    password: &str,
) -> Result<UnwrappedVaultMaterial, String> {
    validate_profile_id(expected_profile_id)?;
    if meta.schema_version != VAULT_SCHEMA_VERSION {
        return Err("Unsupported vault metadata schema_version".to_string());
    }
    if meta.profile_id != expected_profile_id {
        return Err("Profile swap detected: vault.meta.json profile_id mismatch".to_string());
    }
    if meta.vault_epoch < 1 {
        return Err("Invalid vault_epoch in vault metadata".to_string());
    }
    meta.kdf.validate()?;
    if meta.password_slot.aead != AEAD_ALGORITHM_NAME {
        return Err("Unsupported password slot AEAD algorithm".to_string());
    }
    if !meta.recovery_enabled && meta.recovery_slot.is_some() {
        return Err("Inconsistent recovery metadata configuration".to_string());
    }

    let salt = Zeroizing::new(
        BASE64
            .decode(&meta.password_slot.salt_b64)
            .map_err(|_| "Corrupted salt_b64 in vault metadata".to_string())?,
    );
    let nonce_vec = Zeroizing::new(
        BASE64
            .decode(&meta.password_slot.nonce_b64)
            .map_err(|_| "Corrupted nonce_b64 in vault metadata".to_string())?,
    );
    if nonce_vec.len() != NONCE_LEN {
        return Err("Invalid AEAD nonce length in vault metadata".to_string());
    }
    let ciphertext = BASE64
        .decode(&meta.password_slot.wrapped_dek_b64)
        .map_err(|_| "Corrupted wrapped_dek_b64 in vault metadata".to_string())?;

    let kek = derive_kek_argon2id(password, &salt, &meta.kdf)?;
    let aad = build_canonical_aad(
        meta.schema_version,
        &meta.profile_id,
        meta.vault_epoch,
        &meta.kdf,
        meta.recovery_enabled,
        "password",
        &meta.password_slot.salt_b64,
        &meta.password_slot.aead,
    )?;

    let cipher = XChaCha20Poly1305::new_from_slice(&*kek)
        .map_err(|e| format!("Failed initializing XChaCha20Poly1305: {e}"))?;
    let nonce = XNonce::from_slice(&nonce_vec);
    let plaintext = Zeroizing::new(
        cipher
            .decrypt(
                nonce,
                Payload {
                    msg: &ciphertext,
                    aad: &aad,
                },
            )
            .map_err(|_| "Invalid password or tampered vault metadata".to_string())?,
    );

    if plaintext.len() != KEY_LEN {
        return Err("Unwrapped DEK has invalid key length".to_string());
    }

    let mut dek = Zeroizing::new([0u8; KEY_LEN]);
    dek.copy_from_slice(&plaintext);

    verify_metadata_mac(&dek, meta)?;

    Ok(UnwrappedVaultMaterial {
        metadata: UnwrappedSummary {
            profile_id: meta.profile_id.clone(),
            vault_epoch: meta.vault_epoch,
        },
        dek,
    })
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct EncryptedAvatarBlob {
    pub version: u32,
    pub profile_id: String,
    pub avatar_id: String,
    pub mime_type: String,
    pub aead: String,
    pub nonce_b64: String,
    pub ciphertext_b64: String,
}

pub fn validate_avatar_id(avatar_id: &str) -> Result<(), String> {
    let Some(hex_part) = avatar_id.strip_prefix("av_") else {
        return Err("Invalid encrypted avatar identifier format".to_string());
    };
    if hex_part.len() != 16 || !hex_part.bytes().all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f')) {
        return Err("Invalid encrypted avatar identifier hex".to_string());
    }
    Ok(())
}

pub fn generate_avatar_id() -> Result<String, String> {
    let mut raw = [0u8; 8];
    getrandom::fill(&mut raw).map_err(|e| format!("CSPRNG avatar ID generation failed: {e}"))?;
    let mut id = String::with_capacity(19);
    id.push_str("av_");
    for byte in raw {
        use std::fmt::Write;
        let _ = write!(&mut id, "{byte:02x}");
    }
    Ok(id)
}

/// Validates avatar payload size (<= 5 MiB) and image magic header bytes strictly.
pub fn validate_image_payload(mime_type: &str, bytes: &[u8]) -> Result<&'static str, String> {
    if bytes.is_empty() || bytes.len() > MAX_AVATAR_BYTES {
        return Err("Profile photo must be between 1 byte and 5 MiB.".to_string());
    }

    let normalized = mime_type.trim().to_ascii_lowercase();
    let is_jpeg = bytes.len() >= 3 && bytes[0..3] == [0xFF, 0xD8, 0xFF];
    let is_png = bytes.len() >= 8 && bytes[0..8] == [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
    let is_webp = bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP";

    match normalized.as_str() {
        "image/jpeg" | "image/jpg" if is_jpeg => Ok("image/jpeg"),
        "image/png" if is_png => Ok("image/png"),
        "image/webp" if is_webp => Ok("image/webp"),
        _ => {
            if is_jpeg {
                Ok("image/jpeg")
            } else if is_png {
                Ok("image/png")
            } else if is_webp {
                Ok("image/webp")
            } else {
                Err("Invalid image format. Allowed formats are JPG, PNG, and WebP.".to_string())
            }
        }
    }
}

fn build_avatar_aad(
    version: u32,
    profile_id: &str,
    avatar_id: &str,
    mime_type: &str,
) -> Result<Vec<u8>, String> {
    serde_json::to_vec(&(version, profile_id, avatar_id, mime_type))
        .map_err(|e| format!("Failed serializing avatar AAD: {e}"))
}

pub fn encrypt_avatar_blob(
    dek: &[u8; KEY_LEN],
    profile_id: &str,
    avatar_id: &str,
    mime_type: &str,
    plaintext: &[u8],
) -> Result<EncryptedAvatarBlob, String> {
    validate_profile_id(profile_id)?;
    validate_avatar_id(avatar_id)?;
    let verified_mime = validate_image_payload(mime_type, plaintext)?;

    let k_files = derive_k_files(dek)?;
    let nonce_bytes = random_bytes::<NONCE_LEN>()?;
    let aad = build_avatar_aad(AVATAR_BLOB_VERSION, profile_id, avatar_id, verified_mime)?;
    let cipher = XChaCha20Poly1305::new_from_slice(&*k_files)
        .map_err(|e| format!("Failed initializing avatar cipher: {e}"))?;
    let ciphertext = cipher
        .encrypt(
            XNonce::from_slice(&*nonce_bytes),
            Payload {
                msg: plaintext,
                aad: &aad,
            },
        )
        .map_err(|e| format!("Failed encrypting avatar image: {e}"))?;

    Ok(EncryptedAvatarBlob {
        version: AVATAR_BLOB_VERSION,
        profile_id: profile_id.to_string(),
        avatar_id: avatar_id.to_string(),
        mime_type: verified_mime.to_string(),
        aead: AEAD_ALGORITHM_NAME.to_string(),
        nonce_b64: BASE64.encode(nonce_bytes),
        ciphertext_b64: BASE64.encode(ciphertext),
    })
}

pub fn decrypt_avatar_blob(
    dek: &[u8; KEY_LEN],
    expected_profile_id: &str,
    expected_avatar_id: &str,
    blob: &EncryptedAvatarBlob,
) -> Result<(String, Vec<u8>), String> {
    validate_profile_id(expected_profile_id)?;
    validate_avatar_id(expected_avatar_id)?;
    if blob.version != AVATAR_BLOB_VERSION {
        return Err("Unsupported encrypted avatar version".to_string());
    }
    if blob.profile_id != expected_profile_id {
        return Err("Profile swap detected: avatar belongs to another profile".to_string());
    }
    if blob.avatar_id != expected_avatar_id {
        return Err("Avatar mismatch detected".to_string());
    }
    if blob.aead != AEAD_ALGORITHM_NAME {
        return Err("Unsupported avatar AEAD algorithm".to_string());
    }

    let nonce_vec = Zeroizing::new(
        BASE64
            .decode(&blob.nonce_b64)
            .map_err(|_| "Corrupted avatar nonce_b64".to_string())?,
    );
    if nonce_vec.len() != NONCE_LEN {
        return Err("Invalid avatar nonce length".to_string());
    }
    let ciphertext = BASE64
        .decode(&blob.ciphertext_b64)
        .map_err(|_| "Corrupted avatar ciphertext_b64".to_string())?;

    let k_files = derive_k_files(dek)?;
    let aad = build_avatar_aad(
        blob.version,
        &blob.profile_id,
        &blob.avatar_id,
        &blob.mime_type,
    )?;
    let cipher = XChaCha20Poly1305::new_from_slice(&*k_files)
        .map_err(|e| format!("Failed initializing avatar cipher: {e}"))?;
    let plaintext = cipher
        .decrypt(
            XNonce::from_slice(&nonce_vec),
            Payload {
                msg: &ciphertext,
                aad: &aad,
            },
        )
        .map_err(|_| "Avatar decryption failed (corrupted or cross-profile file)".to_string())?;

    Ok((blob.mime_type.clone(), plaintext))
}

fn write_private_atomic_bytes(dest_path: &Path, payload: &[u8]) -> Result<(), String> {
    let parent = dest_path
        .parent()
        .ok_or_else(|| "Target path missing parent directory".to_string())?;
    fs::create_dir_all(parent).map_err(|e| format!("Failed creating parent directory: {e}"))?;
    let file_name = dest_path
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or_else(|| "Target path missing filename".to_string())?;
    let tmp_path = parent.join(format!("{file_name}.tmp"));

    let mut open_opts = OpenOptions::new();
    open_opts.write(true).create(true).truncate(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        open_opts.mode(0o600);
    }

    {
        let mut file = open_opts
            .open(&tmp_path)
            .map_err(|e| format!("Failed opening temp file: {e}"))?;
        file.write_all(payload)
            .map_err(|e| format!("Failed writing temp file: {e}"))?;
        file.sync_all()
            .map_err(|e| format!("Failed fsyncing temp file: {e}"))?;
    }

    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = fs::set_permissions(&tmp_path, fs::Permissions::from_mode(0o600));
    }

    fs::rename(&tmp_path, dest_path)
        .map_err(|e| format!("Failed atomically replacing target file: {e}"))?;

    #[cfg(unix)]
    {
        if let Ok(dir_handle) = fs::File::open(parent) {
            let _ = dir_handle.sync_all();
        }
    }

    Ok(())
}

pub fn write_vault_metadata_atomic(meta_path: &Path, meta: &VaultMetadata) -> Result<(), String> {
    let serialized = serde_json::to_vec_pretty(meta)
        .map_err(|e| format!("Failed serializing vault.meta.json: {e}"))?;
    write_private_atomic_bytes(meta_path, &serialized)
}

pub fn write_avatar_atomic(avatar_path: &Path, blob: &EncryptedAvatarBlob) -> Result<(), String> {
    let serialized = serde_json::to_vec(blob)
        .map_err(|e| format!("Failed serializing encrypted avatar: {e}"))?;
    write_private_atomic_bytes(avatar_path, &serialized)
}

pub fn read_avatar_blob(avatar_path: &Path) -> Result<EncryptedAvatarBlob, String> {
    let raw = fs::read(avatar_path).map_err(|e| format!("Failed reading encrypted avatar: {e}"))?;
    serde_json::from_slice(&raw).map_err(|_| "Corrupted encrypted avatar file".to_string())
}

pub fn read_vault_metadata(meta_path: &Path) -> Result<VaultMetadata, String> {
    let raw = fs::read(meta_path)
        .map_err(|e| format!("Failed reading vault.meta.json: {e}"))?;
    serde_json::from_slice(&raw)
        .map_err(|_| "Corrupted vault.meta.json JSON structure".to_string())
}

#[cfg(test)]
mod tests {
    use std::time::Instant;

    use super::{
        create_vault_metadata, derive_k_db_hex, derive_k_files, read_vault_metadata,
        unwrap_vault_metadata, write_vault_metadata_atomic, KdfParams, ARGON2_ITERATIONS,
        ARGON2_MEMORY_KIB, ARGON2_PARALLELISM,
    };

    #[test]
    fn validates_argon2id_wrapping_and_key_separation() {
        let profile_id = "prof_0123456789abcdef";
        let password = "Correct-Horse-Battery-Staple-99";
        let kdf = KdfParams::desktop_default();
        assert_eq!(kdf.memory_kib, ARGON2_MEMORY_KIB);
        assert_eq!(kdf.iterations, ARGON2_ITERATIONS);
        assert_eq!(kdf.parallelism, ARGON2_PARALLELISM);

        let started = Instant::now();
        let (meta, created_dek) =
            create_vault_metadata(profile_id, password, kdf).expect("create metadata");
        let elapsed_ms = started.elapsed().as_secs_f64() * 1000.0;
        eprintln!(
            "Rust argon2id derivation benchmark (m={}, t={}, p={}): {:.2} ms",
            meta.kdf.memory_kib, meta.kdf.iterations, meta.kdf.parallelism, elapsed_ms
        );

        let unwrapped =
            unwrap_vault_metadata(&meta, profile_id, password).expect("unwrap with valid password");
        assert_eq!(unwrapped.dek.as_slice(), created_dek.as_slice());

        let k_db = derive_k_db_hex(&unwrapped.dek).expect("k_db");
        let k_files = derive_k_files(&unwrapped.dek).expect("k_files");
        assert_eq!(k_db.len(), 64);
        assert_ne!(k_db.as_bytes(), &created_dek[..]);
        assert_ne!(k_files.as_slice(), created_dek.as_slice());

        // Wrong password rejection
        let bad_pw = unwrap_vault_metadata(&meta, profile_id, "WrongPassword!123");
        assert!(bad_pw.is_err());
    }

    #[test]
    fn detects_metadata_tampering_and_profile_swapping() {
        let profile_a = "prof_1111111111111111";
        let profile_b = "prof_2222222222222222";
        let password = "StrongDesktopPassword#42";

        let (meta, _) = create_vault_metadata(profile_a, password, KdfParams::desktop_default())
            .expect("create metadata");

        // Profile swap check
        assert!(unwrap_vault_metadata(&meta, profile_b, password).is_err());

        // Tamper vault_epoch (bound by both AAD and HMAC)
        let mut tampered_epoch = meta.clone();
        tampered_epoch.vault_epoch = 2;
        assert!(unwrap_vault_metadata(&tampered_epoch, profile_a, password).is_err());

        // Tamper KDF iterations (bound by both AAD and HMAC)
        let mut tampered_kdf = meta.clone();
        tampered_kdf.kdf.iterations = 1;
        assert!(unwrap_vault_metadata(&tampered_kdf, profile_a, password).is_err());

        // Tamper recovery_enabled flag (bound by both AAD and HMAC)
        let mut tampered_rec = meta.clone();
        tampered_rec.recovery_enabled = true;
        assert!(unwrap_vault_metadata(&tampered_rec, profile_a, password).is_err());

        // Tamper standalone meta_mac_b64 (even with valid AEAD tag!)
        let mut tampered_mac = meta.clone();
        tampered_mac.meta_mac_b64 = base64::Engine::encode(
            &base64::engine::general_purpose::STANDARD,
            [0xAAu8; 32],
        );
        assert!(unwrap_vault_metadata(&tampered_mac, profile_a, password).is_err());
    }

    #[test]
    fn writes_metadata_atomically_with_restrictive_permissions() {
        let base = std::env::temp_dir().join(format!("routewise_meta_atomic_{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&base);
        std::fs::create_dir_all(&base).unwrap();

        let profile_id = "prof_abcdef0123456789";
        let (meta, _) =
            create_vault_metadata(profile_id, "Password123!", KdfParams::desktop_default())
                .unwrap();
        let meta_path = base.join("vault.meta.json");
        write_vault_metadata_atomic(&meta_path, &meta).unwrap();
        assert!(!base.join("vault.meta.json.tmp").exists());

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let mode = std::fs::metadata(&meta_path).unwrap().permissions().mode() & 0o777;
            assert_eq!(mode, 0o600);
        }

        let loaded = read_vault_metadata(&meta_path).unwrap();
        assert_eq!(loaded.profile_id, profile_id);
        assert_eq!(loaded.meta_mac_b64, meta.meta_mac_b64);

        let _ = std::fs::remove_dir_all(&base);
    }
}
