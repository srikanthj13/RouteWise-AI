use std::fs;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};

#[derive(Debug, Clone)]
#[allow(dead_code)]
pub struct DesktopAppPaths {
    pub local_data_dir: PathBuf,
    pub shared_dir: PathBuf,
    pub profiles_dir: PathBuf,
    pub config_dir: PathBuf,
    pub logs_dir: PathBuf,
}

fn ensure_private_dir(path: &Path) -> std::io::Result<()> {
    fs::create_dir_all(path)?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(path, fs::Permissions::from_mode(0o700))?;
    }
    Ok(())
}

/// Resolves standard cross-platform Tauri 2 directories and creates base folders
/// with restricted permissions on Unix.
pub fn ensure_app_dirs(app: &AppHandle) -> tauri::Result<DesktopAppPaths> {
    let resolver = app.path();
    let local_data_dir = resolver.app_local_data_dir()?;
    let config_dir = resolver.app_config_dir()?;
    let logs_dir = resolver.app_log_dir()?;

    let shared_dir = local_data_dir.join("shared");
    let profiles_dir = local_data_dir.join("profiles");

    ensure_private_dir(&local_data_dir)?;
    ensure_private_dir(&shared_dir)?;
    ensure_private_dir(&profiles_dir)?;
    ensure_private_dir(&config_dir)?;
    ensure_private_dir(&logs_dir)?;

    Ok(DesktopAppPaths {
        local_data_dir,
        shared_dir,
        profiles_dir,
        config_dir,
        logs_dir,
    })
}

#[cfg(test)]
mod tests {
    use super::ensure_private_dir;

    #[test]
    fn creates_private_subdirectories() {
        let base = std::env::temp_dir().join(format!(
            "routewise_paths_test_{}",
            std::process::id()
        ));
        let target = base.join("shared");
        ensure_private_dir(&target).expect("should create private directory");
        assert!(target.is_dir());

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let mode = std::fs::metadata(&target)
                .expect("metadata should succeed")
                .permissions()
                .mode()
                & 0o777;
            assert_eq!(mode, 0o700);
        }

        let _ = std::fs::remove_dir_all(&base);
    }
}
