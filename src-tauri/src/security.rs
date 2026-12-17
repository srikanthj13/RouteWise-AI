use tauri::webview::NewWindowResponse;
use tauri::{AppHandle, WebviewWindowBuilder};
use tauri_plugin_opener::OpenerExt;
use url::Url;

const TRUSTED_EXTERNAL_HOSTS: &[&str] = &[
    "www.irctc.co.in",
    "www.google.com",
    "www.redbus.in",
    "www.openstreetmap.org",
    "openstreetmap.org",
    "platform.openai.com",
    "github.com",
];

/// Returns true only for HTTPS URLs targeting explicitly allowlisted external portals.
pub fn is_trusted_external_url(url: &Url) -> bool {
    if url.scheme() != "https" {
        return false;
    }
    let Some(host) = url.host_str() else {
        return false;
    };
    let lower = host.to_ascii_lowercase();
    TRUSTED_EXTERNAL_HOSTS.iter().any(|allowed| *allowed == lower)
}

/// Returns true only for the application's own local WebView origins.
pub fn is_allowed_app_navigation(url: &Url) -> bool {
    if url.as_str() == "about:blank" {
        return true;
    }

    let scheme = url.scheme();
    let host = url.host_str().map(|h| h.to_ascii_lowercase());

    match (scheme, host.as_deref()) {
        ("tauri", Some("localhost")) => true,
        ("http" | "https", Some("tauri.localhost")) => true,
        #[cfg(debug_assertions)]
        ("http", Some("localhost" | "127.0.0.1")) => url.port() == Some(1420),
        _ => false,
    }
}

fn open_if_trusted(app: &AppHandle, url: &Url) {
    if is_trusted_external_url(url) {
        let _ = app.opener().open_url(url.as_str(), None::<&str>);
    }
}

/// Creates the main WebView window from tauri.conf.json with navigation and
/// popup guards attached.
pub fn build_main_window(app: &AppHandle) -> tauri::Result<()> {
    let window_config = app
        .config()
        .app
        .windows
        .first()
        .cloned()
        .expect("main window configuration missing in tauri.conf.json");

    let nav_app = app.clone();
    let popup_app = app.clone();

    WebviewWindowBuilder::from_config(app, &window_config)?
        .on_navigation(move |url| {
            if is_allowed_app_navigation(url) {
                return true;
            }
            open_if_trusted(&nav_app, url);
            false
        })
        .on_new_window(move |url, _features| {
            open_if_trusted(&popup_app, &url);
            NewWindowResponse::Deny
        })
        .build()?;

    Ok(())
}

#[cfg(test)]
mod tests {
    use url::Url;

    use super::{is_allowed_app_navigation, is_trusted_external_url};

    #[test]
    fn allowlists_only_trusted_https_hosts() {
        for trusted in [
            "https://www.irctc.co.in/nget/train-search",
            "https://www.google.com/travel/flights",
            "https://www.redbus.in/",
            "https://www.openstreetmap.org/copyright",
        ] {
            let url = Url::parse(trusted).unwrap();
            assert!(is_trusted_external_url(&url), "expected trusted: {trusted}");
        }

        for rejected in [
            "http://www.google.com/travel/flights",
            "https://evil.example.com/",
            "https://www.google.com.evil.example/",
            "file:///etc/passwd",
            "javascript:alert(1)",
        ] {
            let url = Url::parse(rejected).unwrap();
            assert!(!is_trusted_external_url(&url), "expected rejected: {rejected}");
        }
    }

    #[test]
    fn restricts_webview_navigation_to_local_origins() {
        for allowed in [
            "tauri://localhost/#/booking",
            "http://tauri.localhost/",
            "https://tauri.localhost/index.html",
            "about:blank",
        ] {
            let url = Url::parse(allowed).unwrap();
            assert!(is_allowed_app_navigation(&url), "expected allowed nav: {allowed}");
        }

        for blocked in [
            "https://www.google.com/",
            "http://127.0.0.1:8000/api/v1/health",
            "http://evil.localhost/",
        ] {
            let url = Url::parse(blocked).unwrap();
            assert!(!is_allowed_app_navigation(&url), "expected blocked nav: {blocked}");
        }
    }
}
