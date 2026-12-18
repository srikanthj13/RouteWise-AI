use std::collections::HashMap;
use std::fs;
use std::sync::{Arc, Mutex as StdMutex};
use std::time::{Duration, Instant};

use base64::engine::general_purpose::STANDARD as BASE64;
use base64::Engine;
use serde::{Deserialize, Serialize};
use serde_json::json;
use tokio::sync::Mutex as AsyncMutex;
use zeroize::{Zeroize, ZeroizeOnDrop, Zeroizing};

use crate::crypto::{
    create_vault_metadata, decrypt_avatar_blob, derive_k_db_hex, encrypt_avatar_blob,
    generate_avatar_id, generate_profile_id, read_avatar_blob, read_vault_metadata,
    unwrap_vault_metadata, validate_avatar_id, validate_image_payload, write_avatar_atomic,
    write_vault_metadata_atomic, KdfParams,
};
use crate::paths::DesktopAppPaths;
use crate::protocol::ControlCommand;
use crate::proxy::{forward_internal_sidecar_request, forward_sidecar_request, SidecarHttpRequest};
use crate::sidecar::{next_command_id, SidecarManager};

const MIN_PASSWORD_LEN: usize = 8;
const MAX_PASSWORD_LEN: usize = 1024;
const RATE_LIMIT_THRESHOLD: u32 = 5;

#[derive(Zeroize, ZeroizeOnDrop)]
struct UnlockedVaultSession {
    profile_id: String,
    vault_epoch: u64,
    #[zeroize(skip)]
    cipher_version: String,
    dek: Zeroizing<[u8; 32]>,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct PublicVaultStatus {
    pub unlocked: bool,
    pub active_profile_id: Option<String>,
    pub vault_epoch: Option<u64>,
    pub cipher_version: Option<String>,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct CreatedVaultInfo {
    pub profile_id: String,
    pub display_name: String,
    pub vault_epoch: u64,
    pub cipher_version: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct PublicProfileSummary {
    pub id: String,
    pub display_name: String,
    pub initials: String,
    pub accent_color: String,
    pub created_at: String,
    pub last_unlocked_at: Option<String>,
    pub vault_version: u64,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct CreatedProfileSession {
    pub profile: PublicProfileSummary,
    pub vault_status: PublicVaultStatus,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct DecryptedAvatarResponse {
    pub avatar_id: String,
    pub mime_type: String,
    pub data_base64: String,
}

#[derive(Debug, Deserialize)]
struct ProfilesListEnvelope {
    profiles: Vec<PublicProfileSummary>,
}

#[derive(Debug, Default, Clone)]
struct FailedUnlockState {
    consecutive_failures: u32,
    locked_until: Option<Instant>,
}

pub fn backoff_duration_for_failures(consecutive_failures: u32) -> Duration {
    match consecutive_failures {
        0..=4 => Duration::from_secs(0),
        5 => Duration::from_secs(5),
        6 => Duration::from_secs(15),
        _ => Duration::from_secs(30),
    }
}

pub fn validate_display_name(display_name: &str) -> Result<String, String> {
    let cleaned_name = display_name.trim();
    if cleaned_name.is_empty() || cleaned_name.len() > 64 {
        return Err("Profile name must be between 1 and 64 characters.".to_string());
    }
    Ok(cleaned_name.to_string())
}

pub fn validate_new_password(password: &str, confirm_password: &str) -> Result<(), String> {
    let char_count = password.chars().count();
    if char_count < MIN_PASSWORD_LEN {
        return Err(format!(
            "Password must be at least {MIN_PASSWORD_LEN} characters long."
        ));
    }
    if char_count > MAX_PASSWORD_LEN {
        return Err("Password exceeds maximum allowed length.".to_string());
    }
    if password != confirm_password {
        return Err("Password and confirmation do not match.".to_string());
    }
    Ok(())
}

/// Coordinates Rust-side DEK lifecycle and metadata authentication with Python's
/// single-profile SQLCipher engine over the private control pipe.
#[derive(Clone)]
pub struct VaultManager {
    op_lock: Arc<AsyncMutex<()>>,
    session: Arc<StdMutex<Option<UnlockedVaultSession>>>,
    failed_unlocks: Arc<StdMutex<HashMap<String, FailedUnlockState>>>,
}

impl Default for VaultManager {
    fn default() -> Self {
        Self::new()
    }
}

impl VaultManager {
    pub fn new() -> Self {
        Self {
            op_lock: Arc::new(AsyncMutex::new(())),
            session: Arc::new(StdMutex::new(None)),
            failed_unlocks: Arc::new(StdMutex::new(HashMap::new())),
        }
    }

    pub fn clear_unlock_rate_limits_sync(&self) {
        let mut tracker = self.failed_unlocks.lock().expect("unlock rate-limit mutex poisoned");
        tracker.clear();
    }

    fn check_unlock_backoff(&self, profile_id: &str) -> Result<(), String> {
        let tracker = self.failed_unlocks.lock().expect("unlock rate-limit mutex poisoned");
        if let Some(state) = tracker.get(profile_id) {
            if let Some(until) = state.locked_until {
                let now = Instant::now();
                if now < until {
                    let wait_secs = (until - now).as_secs().max(1);
                    return Err(format!(
                        "ERR_UNLOCK_RATE_LIMITED: Too many incorrect password attempts. Wait {wait_secs}s before trying again."
                    ));
                }
            }
        }
        Ok(())
    }

    fn record_failed_unlock(&self, profile_id: &str) -> Option<u64> {
        let mut tracker = self.failed_unlocks.lock().expect("unlock rate-limit mutex poisoned");
        let entry = tracker.entry(profile_id.to_string()).or_default();
        entry.consecutive_failures = entry.consecutive_failures.saturating_add(1);
        let delay = backoff_duration_for_failures(entry.consecutive_failures);
        if !delay.is_zero() {
            entry.locked_until = Some(Instant::now() + delay);
            Some(delay.as_secs())
        } else {
            entry.locked_until = None;
            None
        }
    }

    fn reset_failed_unlock(&self, profile_id: &str) {
        let mut tracker = self.failed_unlocks.lock().expect("unlock rate-limit mutex poisoned");
        tracker.remove(profile_id);
    }

    fn ensure_locked_state(&self) -> Result<(), String> {
        let guard = self.session.lock().expect("vault mutex poisoned");
        if guard.is_some() {
            return Err(
                "ERR_VAULT_ALREADY_OPEN: Lock the active profile before unlocking or creating another"
                    .to_string(),
            );
        }
        Ok(())
    }

    pub fn status(&self) -> PublicVaultStatus {
        let guard = self.session.lock().expect("vault mutex poisoned");
        match guard.as_ref() {
            Some(s) => PublicVaultStatus {
                unlocked: true,
                active_profile_id: Some(s.profile_id.clone()),
                vault_epoch: Some(s.vault_epoch),
                cipher_version: Some(s.cipher_version.clone()),
            },
            None => PublicVaultStatus {
                unlocked: false,
                active_profile_id: None,
                vault_epoch: None,
                cipher_version: None,
            },
        }
    }

    pub fn clear_keys_sync(&self) {
        let mut guard = self.session.lock().expect("vault mutex poisoned");
        let _wiped = guard.take();
    }

    async fn create_vault_inner(
        &self,
        sidecar: &SidecarManager,
        paths: &DesktopAppPaths,
        cleaned_name: &str,
        password: Zeroizing<String>,
    ) -> Result<(CreatedVaultInfo, Zeroizing<[u8; 32]>), String> {
        let profile_id = generate_profile_id()?;
        let staging_dir = paths.resolve_staging_profile_dir(&profile_id)?;
        let (meta, dek) = create_vault_metadata(&profile_id, password.as_str(), KdfParams::desktop_default())?;
        drop(password);

        let result = async {
            let meta_path = staging_dir.join("vault.meta.json");
            write_vault_metadata_atomic(&meta_path, &meta)?;
            let k_db_hex = derive_k_db_hex(&dek)?;

            let req_id = next_command_id("create-vault");
            let ack = sidecar
                .send_command(ControlCommand::create_vault(
                    req_id,
                    profile_id.clone(),
                    cleaned_name.to_string(),
                    k_db_hex.to_string(),
                    meta.vault_epoch,
                ))
                .await?;
            drop(k_db_hex);

            Ok(CreatedVaultInfo {
                profile_id: profile_id.clone(),
                display_name: cleaned_name.to_string(),
                vault_epoch: ack.db_epoch.unwrap_or(meta.vault_epoch),
                cipher_version: ack.cipher_version.unwrap_or_default(),
            })
        }
        .await;

        match result {
            Ok(info) => Ok((info, dek)),
            Err(err) => {
                drop(dek);
                let _ = fs::remove_dir_all(&staging_dir);
                Err(err)
            }
        }
    }

    async fn unlock_with_dek(
        &self,
        sidecar: &SidecarManager,
        profile_id: &str,
        vault_epoch: u64,
        dek: &Zeroizing<[u8; 32]>,
    ) -> Result<PublicVaultStatus, String> {
        let k_db_hex = derive_k_db_hex(dek)?;
        let req_id = next_command_id("unlock-vault");
        let ack = sidecar
            .send_command(ControlCommand::unlock_vault(
                req_id,
                profile_id.to_string(),
                k_db_hex.to_string(),
                vault_epoch,
            ))
            .await?;
        drop(k_db_hex);

        let db_epoch = ack.db_epoch.unwrap_or(0);
        if db_epoch == 0 || db_epoch > vault_epoch {
            let lock_req = next_command_id("lock-vault");
            let _ = sidecar
                .send_command(ControlCommand::lock_vault(lock_req, Some(profile_id.to_string())))
                .await;
            return Err("ERR_SPLIT_EPOCH_MISMATCH: Database epoch invalid relative to metadata".to_string());
        }

        let cipher_version = ack.cipher_version.unwrap_or_default();
        let status = {
            let mut guard = self.session.lock().expect("vault mutex poisoned");
            *guard = Some(UnlockedVaultSession {
                profile_id: profile_id.to_string(),
                vault_epoch,
                cipher_version: cipher_version.clone(),
                dek: dek.clone(),
            });
            PublicVaultStatus {
                unlocked: true,
                active_profile_id: Some(profile_id.to_string()),
                vault_epoch: Some(vault_epoch),
                cipher_version: Some(cipher_version),
            }
        };

        self.reset_failed_unlock(profile_id);
        Ok(status)
    }

    /// Reads minimal unencrypted profile picker summaries from the sidecar `app_meta.db`.
    pub async fn list_profiles(
        &self,
        sidecar: &SidecarManager,
    ) -> Result<Vec<PublicProfileSummary>, String> {
        let res = forward_sidecar_request(
            sidecar,
            SidecarHttpRequest {
                method: "GET".to_string(),
                path: "/api/v1/desktop/profiles".to_string(),
                body: None,
            },
        )
        .await?;

        if res.status != 200 {
            let detail = res
                .body
                .get("detail")
                .and_then(|v| v.as_str())
                .unwrap_or("Failed loading local profiles");
            return Err(detail.to_string());
        }

        let parsed: ProfilesListEnvelope = serde_json::from_value(res.body)
            .map_err(|e| format!("Invalid local profiles response from sidecar: {e}"))?;
        Ok(parsed.profiles)
    }

    /// Creates a new encrypted profile vault using staged metadata + atomic directory move.
    /// Existing profiles are untouched if creation fails or is interrupted.
    pub async fn create_vault(
        &self,
        sidecar: &SidecarManager,
        paths: &DesktopAppPaths,
        display_name: &str,
        password: Zeroizing<String>,
    ) -> Result<CreatedVaultInfo, String> {
        let _op_guard = self.op_lock.lock().await;
        let cleaned_name = validate_display_name(display_name)?;
        let (info, dek) = self
            .create_vault_inner(sidecar, paths, &cleaned_name, password)
            .await?;
        drop(dek);
        Ok(info)
    }

    /// Validates profile inputs, creates an encrypted local vault, and immediately unlocks
    /// it into an active session without re-prompting for the newly created password.
    pub async fn create_and_unlock_vault(
        &self,
        sidecar: &SidecarManager,
        paths: &DesktopAppPaths,
        display_name: &str,
        password: Zeroizing<String>,
        confirm_password: Zeroizing<String>,
    ) -> Result<CreatedProfileSession, String> {
        let _op_guard = self.op_lock.lock().await;
        self.ensure_locked_state()?;

        let cleaned_name = validate_display_name(display_name)?;
        validate_new_password(password.as_str(), confirm_password.as_str())?;
        drop(confirm_password);

        let existing = self.list_profiles(sidecar).await?;
        if existing
            .iter()
            .any(|p| p.display_name.trim().eq_ignore_ascii_case(&cleaned_name))
        {
            return Err(
                "ERR_DUPLICATE_PROFILE_NAME: A local profile with this name already exists.".to_string(),
            );
        }

        let (created, dek) = self
            .create_vault_inner(sidecar, paths, &cleaned_name, password)
            .await?;
        let unlock_res = self
            .unlock_with_dek(sidecar, &created.profile_id, created.vault_epoch, &dek)
            .await;
        drop(dek);
        let vault_status = unlock_res?;

        let profiles = self.list_profiles(sidecar).await.unwrap_or_default();
        let profile = profiles
            .into_iter()
            .find(|p| p.id == created.profile_id)
            .unwrap_or_else(|| PublicProfileSummary {
                id: created.profile_id.clone(),
                display_name: created.display_name.clone(),
                initials: cleaned_name
                    .split_whitespace()
                    .take(2)
                    .filter_map(|w| w.chars().next())
                    .collect::<String>()
                    .to_uppercase(),
                accent_color: "#0f766e".to_string(),
                created_at: String::new(),
                last_unlocked_at: None,
                vault_version: 1,
            });

        Ok(CreatedProfileSession {
            profile,
            vault_status,
        })
    }

    /// Verifies password, unwraps DEK, authenticates vault metadata, and instructs Python
    /// to verify SQLCipher integrity + profile/epoch cross-checks via K_db only.
    pub async fn unlock_vault(
        &self,
        sidecar: &SidecarManager,
        paths: &DesktopAppPaths,
        profile_id: &str,
        password: Zeroizing<String>,
    ) -> Result<PublicVaultStatus, String> {
        let _op_guard = self.op_lock.lock().await;
        self.ensure_locked_state()?;
        self.check_unlock_backoff(profile_id)?;

        if password.is_empty() {
            return Err("ERR_INVALID_PASSWORD: Password is required.".to_string());
        }

        let profile_dir = paths.resolve_profile_dir(profile_id)?;
        let meta_path = profile_dir.join("vault.meta.json");
        let meta = read_vault_metadata(&meta_path)?;
        let unwrapped = match unwrap_vault_metadata(&meta, profile_id, password.as_str()) {
            Ok(mat) => mat,
            Err(err) => {
                drop(password);
                if let Some(wait_secs) = self.record_failed_unlock(profile_id) {
                    return Err(format!(
                        "ERR_UNLOCK_RATE_LIMITED: Incorrect password. Too many failed attempts ({RATE_LIMIT_THRESHOLD}+); wait {wait_secs}s before trying again."
                    ));
                }
                return Err(format!("ERR_INVALID_PASSWORD: {err}"));
            }
        };
        drop(password);

        let res = self
            .unlock_with_dek(sidecar, profile_id, meta.vault_epoch, &unwrapped.dek)
            .await;
        drop(unwrapped);
        res
    }

    /// Zeroizes active DEK material first and closes the Python SQLCipher connection + WAL.
    pub async fn lock_vault(&self, sidecar: &SidecarManager) -> Result<PublicVaultStatus, String> {
        let _op_guard = self.op_lock.lock().await;

        let active_id = {
            let mut guard = self.session.lock().expect("vault mutex poisoned");
            let removed = guard.take();
            removed.map(|s| s.profile_id.clone())
        };

        let req_id = next_command_id("lock-vault");
        sidecar
            .send_command(ControlCommand::lock_vault(req_id, active_id))
            .await?;

        Ok(self.status())
    }

    fn snapshot_unlocked_session(&self) -> Result<(String, Zeroizing<[u8; 32]>), String> {
        let guard = self.session.lock().expect("vault mutex poisoned");
        let Some(session) = guard.as_ref() else {
            return Err("ERR_VAULT_LOCKED: Unlock a local profile first.".to_string());
        };
        Ok((session.profile_id.clone(), session.dek.clone()))
    }

    /// Validates, encrypts (XChaCha20-Poly1305 under profile-specific K_files), and stores
    /// a profile photo exclusively inside the active profile's encrypted avatars directory.
    pub async fn save_profile_avatar(
        &self,
        sidecar: &SidecarManager,
        paths: &DesktopAppPaths,
        data_base64: &str,
        mime_type: &str,
    ) -> Result<DecryptedAvatarResponse, String> {
        let _op_guard = self.op_lock.lock().await;
        if data_base64.len() > 7_200_000 {
            return Err("Profile photo exceeds the 5 MiB size limit.".to_string());
        }
        let (profile_id, dek) = self.snapshot_unlocked_session()?;
        let raw_bytes = BASE64
            .decode(data_base64.trim())
            .map_err(|_| "Invalid base64 image upload payload.".to_string())?;
        let verified_mime = validate_image_payload(mime_type, &raw_bytes)?;

        let avatar_id = generate_avatar_id()?;
        let blob = encrypt_avatar_blob(&dek, &profile_id, &avatar_id, verified_mime, &raw_bytes)?;
        let avatars_dir = paths.resolve_profile_dir(&profile_id)?.join("avatars");
        crate::paths::ensure_private_dir(&avatars_dir)
            .map_err(|e| format!("Failed creating encrypted avatars directory: {e}"))?;
        let avatar_path = avatars_dir.join(format!("{avatar_id}.enc"));
        write_avatar_atomic(&avatar_path, &blob)?;

        let sidecar_res = forward_internal_sidecar_request(
            sidecar,
            "POST",
            "/api/v1/desktop/profile/avatar-ref",
            Some(json!({ "avatar_id": avatar_id })),
        )
        .await;

        let res = match sidecar_res {
            Ok(resp) if resp.status == 200 => resp,
            Ok(resp) => {
                let _ = fs::remove_file(&avatar_path);
                let detail = resp
                    .body
                    .get("detail")
                    .and_then(|v| v.as_str())
                    .unwrap_or("Failed persisting avatar reference");
                return Err(detail.to_string());
            }
            Err(err) => {
                let _ = fs::remove_file(&avatar_path);
                return Err(err);
            }
        };

        if let Some(prev_id) = res.body.get("previous_avatar_id").and_then(|v| v.as_str()) {
            if prev_id != avatar_id && validate_avatar_id(prev_id).is_ok() {
                let prev_path = avatars_dir.join(format!("{prev_id}.enc"));
                let _ = fs::remove_file(prev_path);
            }
        }

        Ok(DecryptedAvatarResponse {
            avatar_id,
            mime_type: verified_mime.to_string(),
            data_base64: BASE64.encode(raw_bytes),
        })
    }

    /// Loads and decrypts the active unlocked profile's encrypted avatar file in Rust memory.
    pub async fn get_profile_avatar(
        &self,
        sidecar: &SidecarManager,
        paths: &DesktopAppPaths,
    ) -> Result<Option<DecryptedAvatarResponse>, String> {
        let _op_guard = self.op_lock.lock().await;
        let (profile_id, dek) = self.snapshot_unlocked_session()?;

        let resp =
            forward_internal_sidecar_request(sidecar, "GET", "/api/v1/desktop/profile", None).await?;
        if resp.status != 200 {
            let detail = resp
                .body
                .get("detail")
                .and_then(|v| v.as_str())
                .unwrap_or("Failed loading active profile");
            return Err(detail.to_string());
        }

        let Some(avatar_id) = resp
            .body
            .get("profile")
            .and_then(|p| p.get("avatar_id"))
            .and_then(|v| v.as_str())
        else {
            return Ok(None);
        };

        validate_avatar_id(avatar_id)?;
        let avatar_path = paths
            .resolve_profile_dir(&profile_id)?
            .join("avatars")
            .join(format!("{avatar_id}.enc"));
        if !avatar_path.is_file() {
            return Ok(None);
        }

        let blob = read_avatar_blob(&avatar_path)?;
        let (mime_type, plaintext) = decrypt_avatar_blob(&dek, &profile_id, avatar_id, &blob)?;
        Ok(Some(DecryptedAvatarResponse {
            avatar_id: avatar_id.to_string(),
            mime_type,
            data_base64: BASE64.encode(plaintext),
        }))
    }

    /// Requires explicit `"DELETE"` confirmation, closes and deletes ONLY the active unlocked
    /// profile's SQLCipher vault, encrypted avatars, and `app_meta.db` registry entry.
    pub async fn delete_active_profile(
        &self,
        sidecar: &SidecarManager,
        paths: &DesktopAppPaths,
        confirmation_text: &str,
    ) -> Result<PublicVaultStatus, String> {
        let _op_guard = self.op_lock.lock().await;
        if confirmation_text.trim() != "DELETE" {
            return Err("Type DELETE explicitly to confirm permanent profile deletion.".to_string());
        }

        let active_id = {
            let mut guard = self.session.lock().expect("vault mutex poisoned");
            let removed = guard.take();
            match removed {
                Some(s) => s.profile_id.clone(),
                None => return Err("ERR_VAULT_LOCKED: Unlock the profile before deleting it.".to_string()),
            }
        };

        let profile_dir = paths.resolve_profile_dir(&active_id)?;
        self.reset_failed_unlock(&active_id);

        let req_id = next_command_id("delete-vault");
        sidecar
            .send_command(ControlCommand::delete_vault(req_id, active_id.clone()))
            .await?;

        if profile_dir.exists() {
            fs::remove_dir_all(&profile_dir)
                .map_err(|e| format!("Failed removing deleted profile directory: {e}"))?;
        }

        Ok(self.status())
    }
}

#[cfg(test)]
mod tests {
    use std::fs::{self, OpenOptions};
    use std::io::{Seek, SeekFrom, Write};
    use std::path::PathBuf;
    use std::time::Duration;

    use serde_json::json;
    use zeroize::Zeroizing;

    use super::VaultManager;
    use crate::crypto::{
        build_canonical_aad, create_vault_metadata, read_vault_metadata, write_vault_metadata_atomic,
        KdfParams, AEAD_ALGORITHM_NAME, VAULT_SCHEMA_VERSION,
    };
    use crate::paths::DesktopAppPaths;
    use crate::proxy::{forward_sidecar_request, SidecarHttpRequest};
    use crate::sidecar::{SidecarLaunchConfig, SidecarManager};

    fn real_python_launch_config(paths: &DesktopAppPaths) -> SidecarLaunchConfig {
        let backend_dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .unwrap()
            .join("backend");
        let venv_python = if cfg!(windows) {
            backend_dir.join(".venv").join("Scripts").join("python.exe")
        } else {
            backend_dir.join(".venv").join("bin").join("python3")
        };
        assert!(
            venv_python.is_file(),
            "backend/.venv interpreter missing at {}",
            venv_python.display()
        );
        SidecarLaunchConfig {
            program: venv_python,
            args: vec!["-m".to_string(), "app.main_desktop".to_string()],
            current_dir: Some(backend_dir.clone()),
            extra_env: vec![(
                "PYTHONPATH".to_string(),
                backend_dir.to_string_lossy().to_string(),
            )],
            app_data_dir: paths.local_data_dir.clone(),
            logs_dir: paths.logs_dir.clone(),
            profiles_dir: paths.profiles_dir.clone(),
            startup_timeout: Duration::from_secs(15),
            shutdown_timeout: Duration::from_secs(3),
        }
    }

    fn test_paths(name: &str) -> (PathBuf, DesktopAppPaths) {
        let root = std::env::temp_dir().join(format!(
            "routewise_vault_rust_e2e_{name}_{}",
            std::process::id()
        ));
        let _ = fs::remove_dir_all(&root);
        let paths = DesktopAppPaths::from_root(&root).unwrap();
        (root, paths)
    }

    #[test]
    fn e2e_vault_create_unlock_lock_isolation_tamper_and_recovery() {
        tauri::async_runtime::block_on(async {
            let (root, paths) = test_paths("full");

            // Simulate leftover interrupted staging directory before startup cleanup runs.
            let stale_dir = paths.profiles_dir.join(".staging").join("prof_aaaaaaaaaaaaaaaa");
            fs::create_dir_all(&stale_dir).unwrap();
            fs::write(stale_dir.join("vault.meta.json"), b"{}").unwrap();
            paths.cleanup_stale_staging();
            assert!(!stale_dir.exists());

            let sidecar = SidecarManager::new();
            let vault = VaultManager::new();

            sidecar
                .start(real_python_launch_config(&paths))
                .await
                .expect("sidecar should boot cleanly");

            // 1. Create Profile A and Profile B
            let prof_a = vault
                .create_vault(
                    &sidecar,
                    &paths,
                    "Alice",
                    Zeroizing::new("AliceSecret#2026!".to_string()),
                )
                .await
                .expect("create Profile A");
            assert!(prof_a.cipher_version.starts_with("4."));
            assert!(!paths.profiles_dir.join(".staging").join(&prof_a.profile_id).exists());

            let prof_b = vault
                .create_vault(
                    &sidecar,
                    &paths,
                    "Bob",
                    Zeroizing::new("BobDifferentSecret!99".to_string()),
                )
                .await
                .expect("create Profile B");

            // Inspect raw bytes of Profile A DB: zero SQLite plaintext header!
            let db_a_path = paths.resolve_profile_dir(&prof_a.profile_id).unwrap().join("profile.db");
            let raw_db_a = fs::read(&db_a_path).unwrap();
            assert!(!raw_db_a.starts_with(b"SQLite format 3"));
            assert!(!raw_db_a.windows(5).any(|w| w == b"Alice"));

            // 2. Wrong password rejected without unlocking
            let bad_pw = vault
                .unlock_vault(
                    &sidecar,
                    &paths,
                    &prof_a.profile_id,
                    Zeroizing::new("WrongPassword!".to_string()),
                )
                .await;
            assert!(bad_pw.is_err());
            assert!(!vault.status().unlocked);

            // 3. Unlock Profile A and store profile-specific route cache via encrypted sidecar
            let st_a = vault
                .unlock_vault(
                    &sidecar,
                    &paths,
                    &prof_a.profile_id,
                    Zeroizing::new("AliceSecret#2026!".to_string()),
                )
                .await
                .expect("unlock Profile A");
            assert!(st_a.unlocked);
            assert!(sidecar.public_status().storage_ready);

            let search_res = forward_sidecar_request(
                &sidecar,
                SidecarHttpRequest {
                    method: "POST".to_string(),
                    path: "/api/v1/routes/search".to_string(),
                    body: Some(json!({
                        "source": "Kolkata",
                        "destination": "Bhubaneswar",
                        "journey_date": "2026-12-25",
                        "budget": 2500,
                        "preference": "balanced"
                    })),
                },
            )
            .await
            .expect("route search while unlocked");
            assert_eq!(search_res.status, 200);

            // 4. Refuse unlocking Profile B while Profile A is still unlocked
            let concurrent_err = vault
                .unlock_vault(
                    &sidecar,
                    &paths,
                    &prof_b.profile_id,
                    Zeroizing::new("BobDifferentSecret!99".to_string()),
                )
                .await;
            assert!(concurrent_err.is_err());

            // 5. Lock Profile A -> verify storage locked & DB still unreadable as plaintext
            let locked = vault.lock_vault(&sidecar).await.expect("lock Profile A");
            assert!(!locked.unlocked);
            assert!(!sidecar.public_status().storage_ready);

            let locked_search = forward_sidecar_request(
                &sidecar,
                SidecarHttpRequest {
                    method: "POST".to_string(),
                    path: "/api/v1/routes/search".to_string(),
                    body: Some(json!({
                        "source": "Kolkata",
                        "destination": "Bhubaneswar",
                        "journey_date": "2026-12-25",
                        "budget": 2500,
                        "preference": "balanced"
                    })),
                },
            )
            .await
            .unwrap();
            assert_eq!(locked_search.status, 503);

            // Confirm shared app_meta.db does NOT leak search destination/queries
            let app_meta_bytes = fs::read(paths.shared_dir.join("app_meta.db")).unwrap();
            assert!(!app_meta_bytes.windows(11).any(|w| w == b"Bhubaneswar"));

            // 6. Failed create_vault with bad name leaves existing Profile A & B completely intact
            let bad_create = vault
                .create_vault(&sidecar, &paths, "   ", Zeroizing::new("Password123!".to_string()))
                .await;
            assert!(bad_create.is_err());

            // 7. Reopen Profile A after lock succeeds cleanly
            let reopened = vault
                .unlock_vault(
                    &sidecar,
                    &paths,
                    &prof_a.profile_id,
                    Zeroizing::new("AliceSecret#2026!".to_string()),
                )
                .await
                .expect("reopen Profile A");
            assert!(reopened.unlocked);
            vault.lock_vault(&sidecar).await.unwrap();

            // 8. Tamper metadata and confirm unlock fails before DB open
            let meta_b_path = paths
                .resolve_profile_dir(&prof_b.profile_id)
                .unwrap()
                .join("vault.meta.json");
            let meta_b = read_vault_metadata(&meta_b_path).unwrap();
            let mut bad_meta_b = meta_b.clone();
            bad_meta_b.kdf.iterations = 2;
            write_vault_metadata_atomic(&meta_b_path, &bad_meta_b).unwrap();
            let meta_tamper_res = vault
                .unlock_vault(
                    &sidecar,
                    &paths,
                    &prof_b.profile_id,
                    Zeroizing::new("BobDifferentSecret!99".to_string()),
                )
                .await;
            assert!(meta_tamper_res.is_err());
            write_vault_metadata_atomic(&meta_b_path, &meta_b).unwrap();

            // 9. Profile swap test: copy Profile B's encrypted DB over Profile A -> rejected!
            let db_b_path = paths.resolve_profile_dir(&prof_b.profile_id).unwrap().join("profile.db");
            let backup_db_a = fs::read(&db_a_path).unwrap();
            fs::copy(&db_b_path, &db_a_path).unwrap();
            let swap_err = vault
                .unlock_vault(
                    &sidecar,
                    &paths,
                    &prof_a.profile_id,
                    Zeroizing::new("AliceSecret#2026!".to_string()),
                )
                .await;
            assert!(swap_err.is_err());
            fs::write(&db_a_path, &backup_db_a).unwrap();

            // 10. Database tampering (flip 1 byte inside ciphertext page of Profile A) -> rejected!
            {
                let mut f = OpenOptions::new().read(true).write(true).open(&db_a_path).unwrap();
                f.seek(SeekFrom::Start(5000)).unwrap();
                f.write_all(&[0x55]).unwrap();
                f.sync_all().unwrap();
            }
            let db_tamper_err = vault
                .unlock_vault(
                    &sidecar,
                    &paths,
                    &prof_a.profile_id,
                    Zeroizing::new("AliceSecret#2026!".to_string()),
                )
                .await;
            assert!(db_tamper_err.is_err());
            assert!(!vault.status().unlocked);

            // Check logs never contain passwords or metadata AAD helper warning check
            let log_text = fs::read_to_string(paths.logs_dir.join("sidecar.log")).unwrap_or_default();
            assert!(!log_text.contains("AliceSecret#2026!"));
            assert!(!log_text.contains("BobDifferentSecret!99"));
            let _unused_check = (
                VAULT_SCHEMA_VERSION,
                AEAD_ALGORITHM_NAME,
                create_vault_metadata as fn(&str, &str, KdfParams) -> _,
                build_canonical_aad as fn(u32, &str, u64, &KdfParams, bool, &str, &str, &str) -> _,
            );

            vault.clear_keys_sync();
            sidecar.shutdown().await;
            let _ = fs::remove_dir_all(&root);
        });
    }

    #[test]
    fn password_and_display_name_validation_and_backoff_curve() {
        use super::{backoff_duration_for_failures, validate_display_name, validate_new_password};

        assert!(validate_display_name("   ").is_err());
        assert_eq!(validate_display_name("  Alice  ").unwrap(), "Alice");
        assert!(validate_display_name(&"a".repeat(65)).is_err());

        assert!(validate_new_password("short", "short").is_err());
        assert!(validate_new_password("LongEnough1!", "Different1!").is_err());
        assert!(validate_new_password("LongEnough1!", "LongEnough1!").is_ok());

        assert_eq!(backoff_duration_for_failures(0).as_secs(), 0);
        assert_eq!(backoff_duration_for_failures(4).as_secs(), 0);
        assert_eq!(backoff_duration_for_failures(5).as_secs(), 5);
        assert_eq!(backoff_duration_for_failures(6).as_secs(), 15);
        assert_eq!(backoff_duration_for_failures(7).as_secs(), 30);
    }

    #[test]
    fn e2e_create_and_unlock_list_profiles_duplicate_and_rate_limit() {
        tauri::async_runtime::block_on(async {
            let (root, paths) = test_paths("phase4b_e2e");
            let sidecar = SidecarManager::new();
            let vault = VaultManager::new();

            sidecar
                .start(real_python_launch_config(&paths))
                .await
                .expect("sidecar should boot cleanly");

            // 1. Fresh launch -> zero profiles listed
            assert!(vault.list_profiles(&sidecar).await.unwrap().is_empty());

            // 2. Reject invalid name/password before creating anything on disk
            assert!(vault
                .create_and_unlock_vault(
                    &sidecar,
                    &paths,
                    "   ",
                    Zeroizing::new("StrongPass!1".to_string()),
                    Zeroizing::new("StrongPass!1".to_string()),
                )
                .await
                .is_err());
            assert!(vault
                .create_and_unlock_vault(
                    &sidecar,
                    &paths,
                    "Traveler",
                    Zeroizing::new("short".to_string()),
                    Zeroizing::new("short".to_string()),
                )
                .await
                .is_err());
            assert!(vault
                .create_and_unlock_vault(
                    &sidecar,
                    &paths,
                    "Traveler",
                    Zeroizing::new("StrongPass!1".to_string()),
                    Zeroizing::new("Mismatch!2".to_string()),
                )
                .await
                .is_err());
            assert!(vault.list_profiles(&sidecar).await.unwrap().is_empty());

            // 3. Create first profile -> immediately unlocked
            let created = vault
                .create_and_unlock_vault(
                    &sidecar,
                    &paths,
                    "Traveler One",
                    Zeroizing::new("StrongPass!1".to_string()),
                    Zeroizing::new("StrongPass!1".to_string()),
                )
                .await
                .expect("create and auto-unlock");
            assert_eq!(created.profile.display_name, "Traveler One");
            assert!(created.vault_status.unlocked);
            assert!(created.profile.last_unlocked_at.is_some());
            assert_eq!(
                vault.list_profiles(&sidecar).await.unwrap().len(),
                1
            );

            // 4. Refuse duplicate profile name while locked
            vault.lock_vault(&sidecar).await.expect("lock active profile");
            let dup_err = vault
                .create_and_unlock_vault(
                    &sidecar,
                    &paths,
                    "  traveler one  ",
                    Zeroizing::new("AnotherPass!2".to_string()),
                    Zeroizing::new("AnotherPass!2".to_string()),
                )
                .await
                .expect_err("duplicate profile name must fail");
            assert!(dup_err.contains("ERR_DUPLICATE_PROFILE_NAME"));
            assert_eq!(vault.list_profiles(&sidecar).await.unwrap().len(), 1);

            // 5. Progressive rate-limiting kicks in on 5th consecutive wrong password
            for attempt in 1..=4 {
                let err = vault
                    .unlock_vault(
                        &sidecar,
                        &paths,
                        &created.profile.id,
                        Zeroizing::new(format!("WrongPassword{attempt}")),
                    )
                    .await
                    .expect_err("wrong password must fail");
                assert!(err.starts_with("ERR_INVALID_PASSWORD:"), "got: {err}");
            }
            let fifth = vault
                .unlock_vault(
                    &sidecar,
                    &paths,
                    &created.profile.id,
                    Zeroizing::new("WrongPassword5".to_string()),
                )
                .await
                .expect_err("5th wrong attempt triggers backoff");
            assert!(fifth.starts_with("ERR_UNLOCK_RATE_LIMITED:"), "got: {fifth}");

            // Even the real password is blocked during active cooldown window
            let blocked = vault
                .unlock_vault(
                    &sidecar,
                    &paths,
                    &created.profile.id,
                    Zeroizing::new("StrongPass!1".to_string()),
                )
                .await
                .expect_err("cooldown must reject immediate retry");
            assert!(blocked.starts_with("ERR_UNLOCK_RATE_LIMITED:"));

            // Clear rate limiter and confirm valid unlock succeeds cleanly
            vault.clear_unlock_rate_limits_sync();
            let unlocked = vault
                .unlock_vault(
                    &sidecar,
                    &paths,
                    &created.profile.id,
                    Zeroizing::new("StrongPass!1".to_string()),
                )
                .await
                .expect("unlock succeeds after cooldown");
            assert!(unlocked.unlocked);

            vault.clear_keys_sync();
            sidecar.shutdown().await;
            let _ = fs::remove_dir_all(&root);
        });
    }

    #[test]
    fn e2e_profile_name_photo_saved_trips_isolation_and_deletion() {
        use base64::engine::general_purpose::STANDARD as BASE64;
        use base64::Engine;

        tauri::async_runtime::block_on(async {
            let (root, paths) = test_paths("profile_ops_e2e");
            let sidecar = SidecarManager::new();
            let vault = VaultManager::new();

            sidecar
                .start(real_python_launch_config(&paths))
                .await
                .expect("sidecar should boot cleanly");

            // 1. Create Profile A and Profile B
            let session_a = vault
                .create_and_unlock_vault(
                    &sidecar,
                    &paths,
                    "Aarav Sharma",
                    Zeroizing::new("AaravPass!2026".to_string()),
                    Zeroizing::new("AaravPass!2026".to_string()),
                )
                .await
                .expect("create and unlock Profile A");
            let prof_a_id = session_a.profile.id.clone();

            // 2. Update display name and verify persistence + duplicate rejection after Profile B created
            let rename_res = forward_sidecar_request(
                &sidecar,
                SidecarHttpRequest {
                    method: "PATCH".to_string(),
                    path: "/api/v1/desktop/profile".to_string(),
                    body: Some(json!({ "display_name": "Aarav S." })),
                },
            )
            .await
            .expect("rename active profile");
            assert_eq!(rename_res.status, 200);
            assert_eq!(rename_res.body["profile"]["display_name"], "Aarav S.");

            // 3. Upload a valid PNG photo, replace it with a second PNG, verify previous .enc deleted
            let png_one: &[u8] = &[
                0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48,
                0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00,
                0x00, 0x1F, 0x15, 0xC4, 0x89,
            ];
            let png_two: &[u8] = &[
                0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48,
                0x44, 0x52, 0x00, 0x00, 0x00, 0x02, 0x00, 0x00, 0x00, 0x02, 0x08, 0x06, 0x00, 0x00,
                0x00, 0x72, 0xB6, 0x0D, 0x24,
            ];
            let av1 = vault
                .save_profile_avatar(&sidecar, &paths, &BASE64.encode(png_one), "image/png")
                .await
                .expect("upload first avatar");
            let av2 = vault
                .save_profile_avatar(&sidecar, &paths, &BASE64.encode(png_two), "image/png")
                .await
                .expect("replace avatar");
            assert_ne!(av1.avatar_id, av2.avatar_id);

            let avatars_a_dir = paths.resolve_profile_dir(&prof_a_id).unwrap().join("avatars");
            assert!(!avatars_a_dir.join(format!("{}.enc", av1.avatar_id)).exists());
            assert!(avatars_a_dir.join(format!("{}.enc", av2.avatar_id)).exists());

            // Verify raw encrypted avatar file on disk does not expose plaintext PNG magic bytes
            let raw_enc = fs::read(avatars_a_dir.join(format!("{}.enc", av2.avatar_id))).unwrap();
            assert!(!raw_enc.windows(8).any(|w| w == &png_two[0..8]));

            // 4. Persist booking route + itinerary in Profile A's encrypted SQLCipher vault
            let save_trip_res = forward_sidecar_request(
                &sidecar,
                SidecarHttpRequest {
                    method: "POST".to_string(),
                    path: "/api/v1/desktop/saved-trips".to_string(),
                    body: Some(json!({
                        "type": "route",
                        "title": "Delhi to Jaipur via Shatabdi Express",
                        "mode": "train",
                        "provider": "Ajmer Shatabdi",
                        "source": "Delhi",
                        "destination": "Jaipur",
                        "price": 980,
                        "duration_minutes": 270,
                        "booking_url": "https://www.irctc.co.in/nget/train-search"
                    })),
                },
            )
            .await
            .expect("save trip in Profile A");
            assert_eq!(save_trip_res.status, 200);
            let trip_a_id = save_trip_res.body["trip"]["id"].as_str().unwrap().to_string();

            // 5. Lock Profile A, create & unlock Profile B -> verify total isolation
            vault.lock_vault(&sidecar).await.expect("lock Profile A");

            let session_b = vault
                .create_and_unlock_vault(
                    &sidecar,
                    &paths,
                    "Meera Nair",
                    Zeroizing::new("MeeraVault#99".to_string()),
                    Zeroizing::new("MeeraVault#99".to_string()),
                )
                .await
                .expect("create and unlock Profile B");
            let prof_b_id = session_b.profile.id.clone();

            assert!(vault
                .get_profile_avatar(&sidecar, &paths)
                .await
                .expect("fetch Profile B avatar")
                .is_none());

            let trips_b = forward_sidecar_request(
                &sidecar,
                SidecarHttpRequest {
                    method: "GET".to_string(),
                    path: "/api/v1/desktop/saved-trips".to_string(),
                    body: None,
                },
            )
            .await
            .expect("list Profile B saved trips");
            assert_eq!(trips_b.status, 200);
            assert_eq!(trips_b.body["count"], 0);

            // Profile B cannot rename itself to Profile A's updated display name
            let dup_rename = forward_sidecar_request(
                &sidecar,
                SidecarHttpRequest {
                    method: "PATCH".to_string(),
                    path: "/api/v1/desktop/profile".to_string(),
                    body: Some(json!({ "display_name": "aarav s." })),
                },
            )
            .await
            .expect("duplicate rename HTTP response");
            assert_eq!(dup_rename.status, 409);

            // Profile B saves its own trip and avatar
            let save_b = forward_sidecar_request(
                &sidecar,
                SidecarHttpRequest {
                    method: "POST".to_string(),
                    path: "/api/v1/desktop/saved-trips".to_string(),
                    body: Some(json!({
                        "type": "itinerary",
                        "title": "3-Day Kochi Coastal Plan",
                        "source": "Bengaluru",
                        "destination": "Kochi",
                        "days": 3,
                        "summary": "Peaceful backwaters and spice heritage."
                    })),
                },
            )
            .await
            .expect("save trip in Profile B");
            assert_eq!(save_b.status, 200);

            vault.lock_vault(&sidecar).await.expect("lock Profile B");

            // 6. Re-unlock Profile A -> verify display name, decrypted photo, and saved trip persisted
            vault
                .unlock_vault(
                    &sidecar,
                    &paths,
                    &prof_a_id,
                    Zeroizing::new("AaravPass!2026".to_string()),
                )
                .await
                .expect("re-unlock Profile A");

            let prof_a_get = forward_sidecar_request(
                &sidecar,
                SidecarHttpRequest {
                    method: "GET".to_string(),
                    path: "/api/v1/desktop/profile".to_string(),
                    body: None,
                },
            )
            .await
            .expect("get Profile A");
            assert_eq!(prof_a_get.body["profile"]["display_name"], "Aarav S.");

            let loaded_av = vault
                .get_profile_avatar(&sidecar, &paths)
                .await
                .expect("get Profile A avatar")
                .expect("avatar should persist");
            assert_eq!(loaded_av.avatar_id, av2.avatar_id);
            assert_eq!(BASE64.decode(&loaded_av.data_base64).unwrap(), png_two);

            let trips_a = forward_sidecar_request(
                &sidecar,
                SidecarHttpRequest {
                    method: "GET".to_string(),
                    path: "/api/v1/desktop/saved-trips".to_string(),
                    body: None,
                },
            )
            .await
            .expect("list Profile A saved trips");
            assert_eq!(trips_a.body["count"], 1);
            assert_eq!(trips_a.body["trips"][0]["id"], trip_a_id);

            // 7. Reject profile deletion without exact "DELETE" confirmation
            let bad_delete = vault
                .delete_active_profile(&sidecar, &paths, "delete")
                .await
                .expect_err("wrong confirmation text must fail");
            assert!(bad_delete.contains("DELETE"));
            assert!(vault.status().unlocked);

            // 8. Delete Profile A -> removes ONLY Profile A, preserves Profile B completely!
            let del_status = vault
                .delete_active_profile(&sidecar, &paths, "DELETE")
                .await
                .expect("delete Profile A");
            assert!(!del_status.unlocked);
            assert!(!paths.resolve_profile_dir(&prof_a_id).unwrap().exists());
            assert!(paths.resolve_profile_dir(&prof_b_id).unwrap().exists());

            let remaining = vault.list_profiles(&sidecar).await.unwrap();
            assert_eq!(remaining.len(), 1);
            assert_eq!(remaining[0].id, prof_b_id);

            // Unlock Profile B and verify its trip is still intact
            vault
                .unlock_vault(
                    &sidecar,
                    &paths,
                    &prof_b_id,
                    Zeroizing::new("MeeraVault#99".to_string()),
                )
                .await
                .expect("Profile B still unlocks cleanly");
            let trips_b_after = forward_sidecar_request(
                &sidecar,
                SidecarHttpRequest {
                    method: "GET".to_string(),
                    path: "/api/v1/desktop/saved-trips".to_string(),
                    body: None,
                },
            )
            .await
            .unwrap();
            assert_eq!(trips_b_after.body["count"], 1);
            assert_eq!(trips_b_after.body["trips"][0]["destination"], "Kochi");

            vault.clear_keys_sync();
            sidecar.shutdown().await;
            let _ = fs::remove_dir_all(&root);
        });
    }
}
