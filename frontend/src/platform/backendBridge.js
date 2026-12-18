import { isDesktopTarget, isTauriWebView } from "./runtime";

function uint8ToBase64(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Converts a decrypted Rust avatar response into a short-lived in-memory Blob URL.
 * Callers must revoke the returned URL cleanly when replaced or unmounted.
 */
export function avatarPayloadToObjectUrl(avatarPayload) {
  if (!avatarPayload?.data_base64 || !avatarPayload?.mime_type) {
    return null;
  }
  const binary = atob(avatarPayload.data_base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: avatarPayload.mime_type }));
}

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

/**
 * Sends a route-allowlisted API request through Rust IPC and unwraps the JSON body,
 * throwing a structured Error on HTTP >= 400 responses.
 */
export async function invokeSidecarApi(method, path, body = null) {
  const res = await sidecarRequest(method, path, body);
  if (!res || typeof res.status !== "number") {
    throw new Error("Malformed response from local desktop engine.");
  }
  if (res.status >= 400) {
    const err = new Error(res.body?.detail || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = res.body?.code || null;
    throw err;
  }
  return res.body;
}

/**
 * Returns non-sensitive local vault lock status (unlocked flag, active profile ID, SQLCipher version).
 */
export async function getVaultStatus() {
  if (!isDesktopTarget() || !isTauriWebView()) {
    return null;
  }

  const { invoke } = await import("@tauri-apps/api/core");
  return invoke("get_vault_status");
}

/**
 * Lists non-sensitive local profile-picker summaries stored in shared app_meta.db.
 */
export async function listLocalProfiles() {
  if (!isDesktopTarget() || !isTauriWebView()) {
    return [];
  }

  const { invoke } = await import("@tauri-apps/api/core");
  return invoke("list_local_profiles");
}

/**
 * Creates a password-protected encrypted local profile in Rust/SQLCipher and immediately unlocks it.
 */
export async function createLocalProfile({ displayName, password, confirmPassword }) {
  if (!isDesktopTarget() || !isTauriWebView()) {
    throw new Error("Local profiles require the Tauri desktop runtime.");
  }

  const { invoke } = await import("@tauri-apps/api/core");
  return invoke("create_local_profile", {
    displayName,
    password,
    confirmPassword,
  });
}

/**
 * Unlocks an existing encrypted local profile via Rust Argon2id + SQLCipher K_db derivation.
 */
export async function unlockLocalProfile({ profileId, password }) {
  if (!isDesktopTarget() || !isTauriWebView()) {
    throw new Error("Local profiles require the Tauri desktop runtime.");
  }

  const { invoke } = await import("@tauri-apps/api/core");
  return invoke("unlock_local_profile", {
    profileId,
    password,
  });
}

/**
 * Clears active DEK memory in Rust and closes the active SQLCipher profile database + WAL.
 */
export async function lockActiveProfile() {
  if (!isDesktopTarget() || !isTauriWebView()) {
    return null;
  }

  const { invoke } = await import("@tauri-apps/api/core");
  return invoke("lock_active_profile");
}

export async function getActiveProfileApi() {
  const data = await invokeSidecarApi("GET", "/api/v1/desktop/profile");
  return data.profile;
}

export async function updateActiveProfileApi(payload) {
  const data = await invokeSidecarApi("PATCH", "/api/v1/desktop/profile", payload);
  if (typeof window !== "undefined" && data?.profile) {
    window.dispatchEvent(new CustomEvent("routewise:profile-updated", { detail: data.profile }));
  }
  return data.profile;
}

export async function uploadProfileAvatarFile(file) {
  if (!isDesktopTarget() || !isTauriWebView()) {
    throw new Error("Profile photo encryption requires the Tauri desktop runtime.");
  }
  const buffer = await file.arrayBuffer();
  const dataBase64 = uint8ToBase64(new Uint8Array(buffer));
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke("upload_profile_avatar", {
    dataBase64,
    mimeType: file.type || "image/png",
  });
}

export async function getProfileAvatarApi() {
  if (!isDesktopTarget() || !isTauriWebView()) {
    return null;
  }
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke("get_profile_avatar");
}

export async function deleteActiveProfileApi(confirmationText) {
  if (!isDesktopTarget() || !isTauriWebView()) {
    throw new Error("Profile deletion requires the Tauri desktop runtime.");
  }
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke("delete_active_profile", { confirmationText });
}

export async function getSavedTripsApi() {
  return invokeSidecarApi("GET", "/api/v1/desktop/saved-trips");
}

export async function saveTripApi(tripData) {
  return invokeSidecarApi("POST", "/api/v1/desktop/saved-trips", tripData);
}

export async function deleteSavedTripApi(tripId) {
  return invokeSidecarApi(
    "DELETE",
    `/api/v1/desktop/saved-trips/${encodeURIComponent(tripId)}`
  );
}

/**
 * Subscribes to sanitized backend and vault lifecycle Tauri events.
 */
export function subscribeDesktopEvents({
  onBackendReady,
  onBackendError,
  onProfileLocked,
  onProfileUnlocked,
}) {
  if (!isDesktopTarget() || !isTauriWebView()) {
    return () => {};
  }

  let disposed = false;
  const unlisteners = [];

  import("@tauri-apps/api/event")
    .then(async ({ listen }) => {
      const bindings = [
        ["backend://ready", onBackendReady],
        ["backend://error", onBackendError],
        ["profile://locked", onProfileLocked],
        ["profile://unlocked", onProfileUnlocked],
      ].filter(([, handler]) => typeof handler === "function");

      for (const [eventName, handler] of bindings) {
        const unlisten = await listen(eventName, (event) => handler(event.payload));
        if (disposed) {
          unlisten();
        } else {
          unlisteners.push(unlisten);
        }
      }
    })
    .catch(() => {});

  return () => {
    disposed = true;
    while (unlisteners.length > 0) {
      const unlisten = unlisteners.pop();
      try {
        unlisten();
      } catch {
        // Ignore cleanup errors on shutdown.
      }
    }
  };
}
