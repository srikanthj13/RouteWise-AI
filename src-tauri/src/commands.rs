use serde::Serialize;
use tauri::AppHandle;
use tauri_plugin_opener::OpenerExt;
use url::Url;

use crate::security::is_trusted_external_url;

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
pub fn open_trusted_external_url(app: AppHandle, url: String) -> Result<(), String> {
    let parsed = Url::parse(&url).map_err(|e| format!("Invalid URL: {e}"))?;
    if !is_trusted_external_url(&parsed) {
        return Err("External URL is not in the trusted allowlist".to_string());
    }

    app.opener()
        .open_url(parsed.as_str(), None::<&str>)
        .map_err(|e| format!("Failed to open external URL: {e}"))
}
