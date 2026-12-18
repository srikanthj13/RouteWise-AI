/**
 * Runtime detection helpers for the Tauri 2 desktop application.
 */

export function isDesktopTarget() {
  return import.meta.env.VITE_APP_TARGET === "desktop";
}

export function isTauriWebView() {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function isDesktopRuntime() {
  return isDesktopTarget() || isTauriWebView();
}
