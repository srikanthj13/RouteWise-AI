import { isDesktopTarget, isTauriWebView } from "./runtime";

const TRUSTED_EXTERNAL_HOSTS = new Set([
  "www.irctc.co.in",
  "www.google.com",
  "www.redbus.in",
  "www.openstreetmap.org",
  "openstreetmap.org",
  "platform.openai.com",
  "github.com",
]);

/**
 * Validates that an external URL uses HTTPS and targets a known trusted host.
 */
export function isTrustedExternalUrl(rawUrl) {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === "https:" &&
      TRUSTED_EXTERNAL_HOSTS.has(parsed.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

/**
 * Opens an allowlisted external URL via Tauri Rust opener on desktop, or
 * standard browser tab on web.
 */
export async function openExternalUrl(rawUrl) {
  if (!isTrustedExternalUrl(rawUrl)) {
    console.warn("Blocked untrusted external URL:", rawUrl);
    return false;
  }

  if (isDesktopTarget()) {
    if (!isTauriWebView()) {
      window.open(rawUrl, "_blank", "noopener,noreferrer");
      return true;
    }
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("open_trusted_external_url", { url: rawUrl });
    return true;
  }

  window.open(rawUrl, "_blank", "noopener,noreferrer");
  return true;
}

/**
 * Click interceptor for external `<a target="_blank">` links.
 * Leaves native web anchor behavior untouched when built for the web target.
 */
export function handleExternalLinkClick(event, rawUrl) {
  if (!isDesktopTarget()) {
    return;
  }
  event.preventDefault();
  void openExternalUrl(rawUrl);
}
