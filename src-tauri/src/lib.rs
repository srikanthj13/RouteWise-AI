mod commands;
#[allow(dead_code)]
mod crypto;
#[allow(dead_code)]
mod paths;
#[allow(dead_code)]
mod protocol;
mod proxy;
mod security;
#[allow(dead_code)]
mod sidecar;
#[allow(dead_code)]
mod vault;

use std::time::Duration;
use tauri::{Emitter, Manager, RunEvent};

#[cfg(target_os = "macos")]
fn install_macos_menu(app: &tauri::AppHandle) -> tauri::Result<()> {
    use tauri::menu::{MenuBuilder, PredefinedMenuItem, SubmenuBuilder};

    let pkg_name = app.package_info().name.clone();
    let app_menu = SubmenuBuilder::new(app, pkg_name)
        .item(&PredefinedMenuItem::about(app, None, None)?)
        .separator()
        .item(&PredefinedMenuItem::services(app, None)?)
        .separator()
        .item(&PredefinedMenuItem::hide(app, None)?)
        .item(&PredefinedMenuItem::hide_others(app, None)?)
        .item(&PredefinedMenuItem::show_all(app, None)?)
        .separator()
        .item(&PredefinedMenuItem::quit(app, None)?)
        .build()?;

    let edit_menu = SubmenuBuilder::new(app, "Edit")
        .item(&PredefinedMenuItem::undo(app, None)?)
        .item(&PredefinedMenuItem::redo(app, None)?)
        .separator()
        .item(&PredefinedMenuItem::cut(app, None)?)
        .item(&PredefinedMenuItem::copy(app, None)?)
        .item(&PredefinedMenuItem::paste(app, None)?)
        .item(&PredefinedMenuItem::select_all(app, None)?)
        .build()?;

    let window_menu = SubmenuBuilder::new(app, "Window")
        .item(&PredefinedMenuItem::minimize(app, None)?)
        .item(&PredefinedMenuItem::close_window(app, None)?)
        .build()?;

    let menu = MenuBuilder::new(app)
        .item(&app_menu)
        .item(&edit_menu)
        .item(&window_menu)
        .build()?;

    app.set_menu(menu)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(sidecar::SidecarManager::new())
        .manage(vault::VaultManager::new())
        .invoke_handler(tauri::generate_handler![
            commands::get_desktop_runtime_info,
            commands::get_backend_status,
            commands::get_vault_status,
            commands::list_local_profiles,
            commands::create_local_profile,
            commands::unlock_local_profile,
            commands::lock_active_profile,
            commands::upload_profile_avatar,
            commands::get_profile_avatar,
            commands::delete_active_profile,
            commands::restart_backend,
            commands::sidecar_request,
            commands::open_trusted_external_url
        ])
        .setup(|app| {
            let handle = app.handle().clone();
            let app_paths = paths::ensure_app_dirs(&handle)?;
            app.manage(app_paths.clone());

            #[cfg(target_os = "macos")]
            install_macos_menu(&handle)?;

            security::build_main_window(&handle)?;

            let sidecar_manager = handle.state::<sidecar::SidecarManager>().inner().clone();
            let boot_handle = handle.clone();
            tauri::async_runtime::spawn(async move {
                match sidecar::resolve_launch_config(&boot_handle, &app_paths) {
                    Ok(launch_cfg) => match sidecar_manager.start(launch_cfg).await {
                        Ok(status) => {
                            let _ = boot_handle.emit("backend://ready", &status);
                        }
                        Err(err) => {
                            let _ = boot_handle.emit("backend://error", &err);
                        }
                    },
                    Err(err) => {
                        let _ = boot_handle.emit("backend://error", &err);
                    }
                }
            });

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building RouteWise AI Tauri application");

    app.run(|app_handle, event| {
        if let RunEvent::Exit = event {
            if let Some(vault) = app_handle.try_state::<vault::VaultManager>() {
                vault.clear_keys_sync();
            }
            if let Some(sidecar) = app_handle.try_state::<sidecar::SidecarManager>() {
                sidecar.shutdown_blocking(Some(Duration::from_secs(3)));
            }
        }
    });
}
