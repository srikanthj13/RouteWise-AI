use serde::Serialize;
use tauri::{AppHandle, Emitter, State};
use tauri_plugin_opener::OpenerExt;
use url::Url;

use crate::paths::DesktopAppPaths;
use crate::proxy::{forward_sidecar_request, SidecarHttpRequest, SidecarHttpResponse};
use crate::security::is_trusted_external_url;
use crate::sidecar::{resolve_launch_config, PublicBackendStatus, SidecarManager};
use crate::vault::{PublicVaultStatus, VaultManager};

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
pub fn get_backend_status(sidecar: State<'_, SidecarManager>) -> PublicBackendStatus {
    sidecar.public_status()
}

#[tauri::command]
pub fn get_vault_status(vault: State<'_, VaultManager>) -> PublicVaultStatus {
    vault.status()
}

#[tauri::command]
pub async fn restart_backend(
    app: AppHandle,
    paths: State<'_, DesktopAppPaths>,
    sidecar: State<'_, SidecarManager>,
    vault: State<'_, VaultManager>,
) -> Result<PublicBackendStatus, String> {
    vault.clear_keys_sync();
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
    sidecar: State<'_, SidecarManager>,
    request: SidecarHttpRequest,
) -> Result<SidecarHttpResponse, String> {
    forward_sidecar_request(sidecar.inner(), request).await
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
