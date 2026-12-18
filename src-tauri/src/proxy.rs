use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::time::Duration;

use crate::sidecar::SidecarManager;

const PERMITTED_ROUTES: &[(&str, &str)] = &[
    ("GET", "/health"),
    ("GET", "/api/v1/desktop/profiles"),
    ("GET", "/api/v1/desktop/profile"),
    ("PATCH", "/api/v1/desktop/profile"),
    ("GET", "/api/v1/desktop/saved-trips"),
    ("POST", "/api/v1/desktop/saved-trips"),
    ("POST", "/api/v1/routes/search"),
    ("POST", "/api/v1/recommendation"),
    ("POST", "/api/v1/itinerary/generate"),
];

fn is_valid_saved_trip_id(id: &str) -> bool {
    (4..=64).contains(&id.len())
        && id
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}

#[derive(Debug, Deserialize)]
pub struct SidecarHttpRequest {
    pub method: String,
    pub path: String,
    #[serde(default)]
    pub body: Option<Value>,
}

#[derive(Debug, Serialize)]
pub struct SidecarHttpResponse {
    pub status: u16,
    pub body: Value,
}

/// Validates that the caller requested an explicitly allowlisted HTTP method and path
/// with no traversal segments, scheme injection, query parameters, or fragments.
pub fn validate_sidecar_route(method: &str, path: &str) -> Result<(&'static str, String), String> {
    let normalized_method = method.trim().to_ascii_uppercase();
    let trimmed_path = path.trim();

    if !trimmed_path.starts_with('/')
        || trimmed_path.starts_with("//")
        || trimmed_path.contains("..")
        || trimmed_path.contains('?')
        || trimmed_path.contains('#')
        || trimmed_path.contains('@')
        || trimmed_path.contains('\\')
        || trimmed_path.chars().any(char::is_whitespace)
    {
        return Err("Invalid sidecar request path".to_string());
    }

    for &(allowed_method, allowed_path) in PERMITTED_ROUTES {
        if normalized_method == allowed_method && trimmed_path == allowed_path {
            return Ok((allowed_method, allowed_path.to_string()));
        }
    }

    if normalized_method == "DELETE" {
        if let Some(trip_id) = trimmed_path.strip_prefix("/api/v1/desktop/saved-trips/") {
            if is_valid_saved_trip_id(trip_id) {
                return Ok(("DELETE", trimmed_path.to_string()));
            }
        }
    }

    Err(format!(
        "Permitted route violation: {} {} is not allowlisted",
        normalized_method, trimmed_path
    ))
}

async fn send_sidecar_http(
    sidecar: &SidecarManager,
    method: &str,
    path: &str,
    body: Option<Value>,
) -> Result<SidecarHttpResponse, String> {
    let (port, token) = sidecar.authorized_endpoint()?;

    let client = reqwest::Client::builder()
        .no_proxy()
        .timeout(Duration::from_secs(30))
        .build()
        .map_err(|e| format!("Failed to construct local sidecar client: {e}"))?;

    let url = format!("http://127.0.0.1:{port}{path}");
    let builder = match method {
        "GET" => client.get(&url),
        "POST" => {
            let payload = body.unwrap_or_else(|| Value::Object(Default::default()));
            client.post(&url).json(&payload)
        }
        "PATCH" => {
            let payload = body.unwrap_or_else(|| Value::Object(Default::default()));
            client.patch(&url).json(&payload)
        }
        "DELETE" => client.delete(&url),
        other => return Err(format!("Unsupported HTTP method: {other}")),
    };

    let response = builder
        .header("X-RouteWise-Sidecar-Token", token.as_str())
        .send()
        .await
        .map_err(|_| "Local backend sidecar is unreachable".to_string())?;

    let status = response.status().as_u16();
    let text = response
        .text()
        .await
        .map_err(|_| "Failed reading response from local backend sidecar".to_string())?;

    let parsed = if text.trim().is_empty() {
        Value::Null
    } else {
        serde_json::from_str(&text).unwrap_or(Value::String(text))
    };

    Ok(SidecarHttpResponse {
        status,
        body: parsed,
    })
}

/// Forwards an allowlisted IPC request to the Rust-managed local sidecar without
/// exposing the sidecar token or ephemeral localhost port to the frontend.
pub async fn forward_sidecar_request(
    sidecar: &SidecarManager,
    req: SidecarHttpRequest,
) -> Result<SidecarHttpResponse, String> {
    let (method, path) = validate_sidecar_route(&req.method, &req.path)?;
    send_sidecar_http(sidecar, method, &path, req.body).await
}

/// Internal-only helper for Rust-owned control workflows (e.g. avatar_id registration).
pub(crate) async fn forward_internal_sidecar_request(
    sidecar: &SidecarManager,
    method: &str,
    path: &str,
    body: Option<Value>,
) -> Result<SidecarHttpResponse, String> {
    send_sidecar_http(sidecar, method, path, body).await
}

#[cfg(test)]
mod tests {
    use super::validate_sidecar_route;

    #[test]
    fn permits_only_allowlisted_sidecar_routes() {
        assert_eq!(
            validate_sidecar_route("get", "/health").unwrap(),
            ("GET", "/health".to_string())
        );
        assert_eq!(
            validate_sidecar_route("POST", "/api/v1/routes/search").unwrap(),
            ("POST", "/api/v1/routes/search".to_string())
        );
        assert_eq!(
            validate_sidecar_route("POST", "/api/v1/recommendation").unwrap(),
            ("POST", "/api/v1/recommendation".to_string())
        );
    }

    #[test]
    fn rejects_unlisted_and_smuggled_sidecar_paths() {
        for (method, path) in [
            ("GET", "/api/v1/auth/me"),
            ("DELETE", "/api/v1/routes/search"),
            ("POST", "/api/v1/routes/search?admin=true"),
            ("GET", "//evil.example/health"),
            ("GET", "/../etc/passwd"),
            ("POST", "https://evil.example/api/v1/routes/search"),
        ] {
            assert!(
                validate_sidecar_route(method, path).is_err(),
                "expected rejection for {method} {path}"
            );
        }
    }
}
