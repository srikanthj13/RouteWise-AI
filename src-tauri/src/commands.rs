use serde::Serialize;
use tauri::{AppHandle, Emitter, State};
use tauri_plugin_opener::OpenerExt;
use url::Url;
use zeroize::Zeroizing;

use crate::paths::DesktopAppPaths;
use crate::proxy::{forward_sidecar_request, SidecarHttpRequest, SidecarHttpResponse};
use crate::security::is_trusted_external_url;
use crate::sidecar::{resolve_launch_config, BackendStateKind, PublicBackendStatus, SidecarManager};
use crate::vault::{
    CreatedProfileSession, DecryptedAvatarResponse, PublicProfileSummary, PublicVaultStatus,
    VaultManager,
};

fn reconcile_dead_sidecar(app: &AppHandle, sidecar: &SidecarManager, vault: &VaultManager) {
    if sidecar.public_status().status != BackendStateKind::Ready && vault.status().unlocked {
        vault.clear_keys_sync();
        let _ = app.emit("profile://locked", vault.status());
    }
}

#[derive(Debug, Serialize)]
pub struct DesktopRuntimeInfo {
    pub app_name: String,
    pub app_version: String,
    pub identifier: String,
    pub os: &'static str,
    pub arch: &'static str,
}

#[tauri::command]
pub fn get_desktop_runtime_info(app: AppHandle) -> DesktopRuntimeInfo {
    let pkg = app.package_info();
    let identifier = app.config().identifier.clone();

    DesktopRuntimeInfo {
        app_name: pkg.name.clone(),
        app_version: pkg.version.to_string(),
        identifier,
        os: std::env::consts::OS,
        arch: std::env::consts::ARCH,
    }
}

#[tauri::command]
pub fn get_backend_status(
    app: AppHandle,
    sidecar: State<'_, SidecarManager>,
    vault: State<'_, VaultManager>,
) -> PublicBackendStatus {
    reconcile_dead_sidecar(&app, sidecar.inner(), vault.inner());
    sidecar.public_status()
}

#[tauri::command]
pub fn get_vault_status(
    app: AppHandle,
    sidecar: State<'_, SidecarManager>,
    vault: State<'_, VaultManager>,
) -> PublicVaultStatus {
    reconcile_dead_sidecar(&app, sidecar.inner(), vault.inner());
    vault.status()
}

#[tauri::command]
pub async fn list_local_profiles(
    sidecar: State<'_, SidecarManager>,
    vault: State<'_, VaultManager>,
) -> Result<Vec<PublicProfileSummary>, String> {
    vault.list_profiles(sidecar.inner()).await
}

#[tauri::command]
pub async fn create_local_profile(
    app: AppHandle,
    paths: State<'_, DesktopAppPaths>,
    sidecar: State<'_, SidecarManager>,
    vault: State<'_, VaultManager>,
    display_name: String,
    password: String,
    confirm_password: String,
) -> Result<CreatedProfileSession, String> {
    let secret_pw = Zeroizing::new(password);
    let secret_confirm = Zeroizing::new(confirm_password);
    let created = vault
        .create_and_unlock_vault(
            sidecar.inner(),
            paths.inner(),
            &display_name,
            secret_pw,
            secret_confirm,
        )
        .await?;
    let _ = app.emit("profile://unlocked", &created.vault_status);
    Ok(created)
}

#[tauri::command]
pub async fn unlock_local_profile(
    app: AppHandle,
    paths: State<'_, DesktopAppPaths>,
    sidecar: State<'_, SidecarManager>,
    vault: State<'_, VaultManager>,
    profile_id: String,
    password: String,
) -> Result<PublicVaultStatus, String> {
    let secret_pw = Zeroizing::new(password);
    let status = vault
        .unlock_vault(sidecar.inner(), paths.inner(), &profile_id, secret_pw)
        .await?;
    let _ = app.emit("profile://unlocked", &status);
    Ok(status)
}

#[tauri::command]
pub async fn lock_active_profile(
    app: AppHandle,
    sidecar: State<'_, SidecarManager>,
    vault: State<'_, VaultManager>,
) -> Result<PublicVaultStatus, String> {
    let status = if sidecar.authorized_endpoint().is_ok() {
        match vault.lock_vault(sidecar.inner()).await {
            Ok(s) => s,
            Err(err) => {
                let _ = app.emit("profile://locked", vault.status());
                return Err(err);
            }
        }
    } else {
        vault.clear_keys_sync();
        vault.status()
    };
    let _ = app.emit("profile://locked", &status);
    Ok(status)
}

#[tauri::command]
pub async fn upload_profile_avatar(
    paths: State<'_, DesktopAppPaths>,
    sidecar: State<'_, SidecarManager>,
    vault: State<'_, VaultManager>,
    data_base64: String,
    mime_type: String,
) -> Result<DecryptedAvatarResponse, String> {
    vault
        .save_profile_avatar(sidecar.inner(), paths.inner(), &data_base64, &mime_type)
        .await
}

#[tauri::command]
pub async fn get_profile_avatar(
    paths: State<'_, DesktopAppPaths>,
    sidecar: State<'_, SidecarManager>,
    vault: State<'_, VaultManager>,
) -> Result<Option<DecryptedAvatarResponse>, String> {
    vault.get_profile_avatar(sidecar.inner(), paths.inner()).await
}

#[tauri::command]
pub async fn delete_active_profile(
    app: AppHandle,
    paths: State<'_, DesktopAppPaths>,
    sidecar: State<'_, SidecarManager>,
    vault: State<'_, VaultManager>,
    confirmation_text: String,
) -> Result<PublicVaultStatus, String> {
    let was_unlocked = vault.status().unlocked;
    match vault
        .delete_active_profile(sidecar.inner(), paths.inner(), &confirmation_text)
        .await
    {
        Ok(status) => {
            let _ = app.emit("profile://locked", &status);
            Ok(status)
        }
        Err(err) => {
            let current = vault.status();
            if was_unlocked && !current.unlocked {
                let _ = app.emit("profile://locked", &current);
            }
            Err(err)
        }
    }
}

#[tauri::command]
pub async fn restart_backend(
    app: AppHandle,
    paths: State<'_, DesktopAppPaths>,
    sidecar: State<'_, SidecarManager>,
    vault: State<'_, VaultManager>,
) -> Result<PublicBackendStatus, String> {
    let was_unlocked = vault.status().unlocked;
    vault.clear_keys_sync();
    if was_unlocked {
        let _ = app.emit("profile://locked", vault.status());
    }
    sidecar.shutdown().await;
    let launch_cfg = resolve_launch_config(&app, paths.inner())?;
    match sidecar.start(launch_cfg).await {
        Ok(status) => {
            let _ = app.emit("backend://ready", &status);
            Ok(status)
        }
        Err(err) => {
            let _ = app.emit("backend://error", &err);
            Err(err)
        }
    }
}

#[tauri::command]
pub async fn sidecar_request(
    app: AppHandle,
    sidecar: State<'_, SidecarManager>,
    vault: State<'_, VaultManager>,
    request: SidecarHttpRequest,
) -> Result<SidecarHttpResponse, String> {
    let res = forward_sidecar_request(sidecar.inner(), request).await;
    if res.is_err() {
        reconcile_dead_sidecar(&app, sidecar.inner(), vault.inner());
    }
    res
}

#[tauri::command]
pub fn open_trusted_external_url(app: AppHandle, url: String) -> Result<(), String> {
    let parsed = Url::parse(&url).map_err(|e| format!("Invalid URL: {e}"))?;
    if !is_trusted_external_url(&parsed) {
        return Err("External URL is not in the trusted allowlist".to_string());
    }

    app.opener()
        .open_url(parsed.as_str(), None::<&str>)
        .map_err(|e| format!("Failed to open external URL: {e}"))
}
