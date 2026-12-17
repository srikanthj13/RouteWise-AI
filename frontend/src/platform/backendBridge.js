import { isDesktopTarget, isTauriWebView } from "./runtime";

/**
 * Queries typed non-sensitive desktop shell metadata from Rust.
 */
export async function getDesktopRuntimeInfo() {
  if (!isDesktopTarget() || !isTauriWebView()) {
    return null;
  }

  const { invoke } = await import("@tauri-apps/api/core");
  return invoke("get_desktop_runtime_info");
}

/**
 * Retrieves non-sensitive Python sidecar status (never exposes port, pid, or token).
 */
export async function getBackendStatus() {
  if (!isDesktopTarget() || !isTauriWebView()) {
    return null;
  }

  const { invoke } = await import("@tauri-apps/api/core");
  return invoke("get_backend_status");
}

/**
 * Restarts the managed Python sidecar via Rust and returns sanitized status.
 */
export async function restartBackend() {
  if (!isDesktopTarget() || !isTauriWebView()) {
    return null;
  }

  const { invoke } = await import("@tauri-apps/api/core");
  return invoke("restart_backend");
}

/**
 * Sends a route-allowlisted API request through the Rust IPC proxy.
 * Sidecar port and X-RouteWise-Sidecar-Token remain strictly inside Rust memory.
 */
export async function sidecarRequest(method, path, body = null) {
  if (!isDesktopTarget() || !isTauriWebView()) {
    throw new Error("sidecarRequest is only available inside the Tauri desktop runtime");
  }

  const { invoke } = await import("@tauri-apps/api/core");
  return invoke("sidecar_request", {
    request: { method, path, body },
  });
}
