/**
 * Build-time and runtime target detection separating web vs. Tauri desktop builds.
 * Vite replaces `import.meta.env.VITE_APP_TARGET` statically so web builds dead-code
 * eliminate desktop-only `@tauri-apps/*` branches.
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

export function getRuntimeTarget() {
  return isDesktopTarget() ? "desktop" : "web";
}
