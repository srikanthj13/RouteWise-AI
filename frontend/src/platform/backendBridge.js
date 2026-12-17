import { isDesktopTarget, isTauriWebView } from "./runtime";

/**
 * Queries typed non-sensitive desktop shell metadata from Rust.
 * Sidecar HTTP proxy and encrypted vault IPC commands are deferred to later milestones.
 */
export async function getDesktopRuntimeInfo() {
  if (!isDesktopTarget() || !isTauriWebView()) {
    return null;
  }

  const { invoke } = await import("@tauri-apps/api/core");
  return invoke("get_desktop_runtime_info");
}
