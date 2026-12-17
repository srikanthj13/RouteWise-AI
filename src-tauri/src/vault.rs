use std::fs;
use std::sync::{Arc, Mutex as StdMutex};

use serde::Serialize;
use tokio::sync::Mutex as AsyncMutex;
use zeroize::{Zeroize, ZeroizeOnDrop, Zeroizing};

use crate::crypto::{
    create_vault_metadata, derive_k_db_hex, generate_profile_id, read_vault_metadata,
    unwrap_vault_metadata, write_vault_metadata_atomic, KdfParams,
};
use crate::paths::DesktopAppPaths;
use crate::protocol::ControlCommand;
use crate::sidecar::{next_command_id, SidecarManager};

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

/// Coordinates Rust-side DEK lifecycle and metadata authentication with Python's
/// single-profile SQLCipher engine over the private control pipe.
#[derive(Clone)]
pub struct VaultManager {
    op_lock: Arc<AsyncMutex<()>>,
    session: Arc<StdMutex<Option<UnlockedVaultSession>>>,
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
        }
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
        let cleaned_name = display_name.trim();
        if cleaned_name.is_empty() || cleaned_name.len() > 64 {
            return Err("Profile name must be between 1 and 64 characters".to_string());
        }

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

        drop(dek);
        if result.is_err() {
            let _ = fs::remove_dir_all(&staging_dir);
        }

        result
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

        {
            let guard = self.session.lock().expect("vault mutex poisoned");
            if guard.is_some() {
                return Err(
                    "ERR_VAULT_ALREADY_OPEN: Lock the active profile before unlocking another".to_string(),
                );
            }
        }

        let profile_dir = paths.resolve_profile_dir(profile_id)?;
        let meta_path = profile_dir.join("vault.meta.json");
        let meta = read_vault_metadata(&meta_path)?;
        let unwrapped = unwrap_vault_metadata(&meta, profile_id, password.as_str())?;
        drop(password);

        let k_db_hex = derive_k_db_hex(&unwrapped.dek)?;
        let req_id = next_command_id("unlock-vault");
        let ack = sidecar
            .send_command(ControlCommand::unlock_vault(
                req_id,
                profile_id.to_string(),
                k_db_hex.to_string(),
                meta.vault_epoch,
            ))
            .await;
        drop(k_db_hex);

        let ack = match ack {
            Ok(frame) => frame,
            Err(err) => {
                drop(unwrapped);
                return Err(err);
            }
        };

        let db_epoch = ack.db_epoch.unwrap_or(0);
        if db_epoch == 0 || db_epoch > meta.vault_epoch {
            let lock_req = next_command_id("lock-vault");
            let _ = sidecar
                .send_command(ControlCommand::lock_vault(lock_req, Some(profile_id.to_string())))
                .await;
            drop(unwrapped);
            return Err("ERR_SPLIT_EPOCH_MISMATCH: Database epoch invalid relative to metadata".to_string());
        }

        let cipher_version = ack.cipher_version.unwrap_or_default();
        let status = {
            let mut guard = self.session.lock().expect("vault mutex poisoned");
            *guard = Some(UnlockedVaultSession {
                profile_id: profile_id.to_string(),
                vault_epoch: meta.vault_epoch,
                cipher_version: cipher_version.clone(),
                dek: unwrapped.dek.clone(),
            });
            PublicVaultStatus {
                unlocked: true,
                active_profile_id: Some(profile_id.to_string()),
                vault_epoch: Some(meta.vault_epoch),
                cipher_version: Some(cipher_version),
            }
        };
        drop(unwrapped);

        Ok(status)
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
}
