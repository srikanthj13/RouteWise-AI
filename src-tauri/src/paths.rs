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

impl DesktopAppPaths {
    #[allow(dead_code)]
    pub fn from_root(base_dir: &Path) -> std::io::Result<Self> {
        let local_data_dir = base_dir.to_path_buf();
        let shared_dir = local_data_dir.join("shared");
        let profiles_dir = local_data_dir.join("profiles");
        let config_dir = local_data_dir.join("config");
        let logs_dir = local_data_dir.join("logs");

        ensure_private_dir(&local_data_dir)?;
        ensure_private_dir(&shared_dir)?;
        ensure_private_dir(&profiles_dir)?;
        ensure_private_dir(&config_dir)?;
        ensure_private_dir(&logs_dir)?;

        Ok(Self {
            local_data_dir,
            shared_dir,
            profiles_dir,
            config_dir,
            logs_dir,
        })
    }

    pub fn resolve_profile_dir(&self, profile_id: &str) -> Result<PathBuf, String> {
        validate_profile_id(profile_id)?;
        let candidate = self.profiles_dir.join(profile_id);
        ensure_child_of(&self.profiles_dir, &candidate)?;
        Ok(candidate)
    }

    pub fn resolve_staging_profile_dir(&self, profile_id: &str) -> Result<PathBuf, String> {
        validate_profile_id(profile_id)?;
        let staging_root = self.profiles_dir.join(".staging");
        ensure_private_dir(&staging_root).map_err(|e| format!("Failed creating staging dir: {e}"))?;
        let candidate = staging_root.join(profile_id);
        ensure_child_of(&staging_root, &candidate)?;
        ensure_private_dir(&candidate)
            .map_err(|e| format!("Failed creating staging profile dir: {e}"))?;
        Ok(candidate)
    }

    pub fn cleanup_stale_staging(&self) {
        let staging_root = self.profiles_dir.join(".staging");
        if let Ok(entries) = fs::read_dir(&staging_root) {
            for entry in entries.flatten() {
                let path = entry.path();
                if path.is_dir() {
                    let _ = fs::remove_dir_all(path);
                } else {
                    let _ = fs::remove_file(path);
                }
            }
        }
    }
}

/// Enforces lowercase `prof_<16-hex>` identifiers to rule out path traversal.
pub fn validate_profile_id(profile_id: &str) -> Result<(), String> {
    let Some(hex_part) = profile_id.strip_prefix("prof_") else {
        return Err("Invalid profile_id: missing 'prof_' prefix".to_string());
    };
    if hex_part.len() != 16
        || !hex_part
            .bytes()
            .all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'))
    {
        return Err("Invalid profile_id format".to_string());
    }
    Ok(())
}

fn ensure_child_of(parent: &Path, child: &Path) -> Result<(), String> {
    let canon_parent = fs::canonicalize(parent)
        .map_err(|e| format!("Failed canonicalizing parent directory: {e}"))?;
    let Some(child_parent) = child.parent() else {
        return Err("Resolved path missing parent directory".to_string());
    };
    let canon_child_parent = fs::canonicalize(child_parent)
        .map_err(|e| format!("Failed canonicalizing target parent directory: {e}"))?;
    if canon_child_parent != canon_parent {
        return Err("Path traversal detected outside profiles directory".to_string());
    }
    Ok(())
}

pub fn ensure_private_dir(path: &Path) -> std::io::Result<()> {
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

    let paths = DesktopAppPaths {
        local_data_dir,
        shared_dir,
        profiles_dir,
        config_dir,
        logs_dir,
    };
    paths.cleanup_stale_staging();
    Ok(paths)
}

#[cfg(test)]
mod tests {
    use super::{ensure_private_dir, validate_profile_id, DesktopAppPaths};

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

    #[test]
    fn validates_profile_ids_and_prevents_path_traversal() {
        assert!(validate_profile_id("prof_0123456789abcdef").is_ok());
        for bad in [
            "",
            "prof_0123",
            "prof_0123456789ABCDEF",
            "prof_../etc/passwd",
            "../prof_0123456789abcdef",
            "prof_0123456789abcdeg",
        ] {
            assert!(validate_profile_id(bad).is_err(), "expected failure for {bad}");
        }

        let base = std::env::temp_dir().join(format!("routewise_prof_path_{}", std::process::id()));
        let paths = DesktopAppPaths::from_root(&base).unwrap();
        assert!(paths.resolve_profile_dir("prof_0123456789abcdef").is_ok());
        assert!(paths.resolve_profile_dir("../escape").is_err());
        let _ = std::fs::remove_dir_all(&base);
    }
}
