import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Moon,
  Plus,
  RotateCcw,
  Sun,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  avatarPayloadToObjectUrl,
  createLocalProfile,
  getBackendStatus,
  getProfileAvatarApi,
  getVaultStatus,
  listLocalProfiles,
  lockActiveProfile,
  restartBackend,
  subscribeDesktopEvents,
  unlockLocalProfile,
} from "./backendBridge";
import { isTauriWebView } from "./runtime";

const THEME_STORAGE_KEY = "routewise-theme";

function readInitialTheme() {
  if (typeof window === "undefined") return "light";
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "dark" : "light";
}

function applyDocumentTheme(theme) {
  if (typeof document === "undefined") return;
  if (theme === "dark") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
}

function formatVaultError(rawError) {
  const text = String(rawError?.message || rawError || "").trim();
  if (!text) return "Unable to access local profile vault.";

  if (text.includes("ERR_DUPLICATE_PROFILE_NAME")) {
    return "A local profile with this name already exists. Choose a unique name.";
  }
  if (text.includes("ERR_UNLOCK_RATE_LIMITED")) {
    return text.replace(/^ERR_UNLOCK_RATE_LIMITED:\s*/i, "");
  }
  if (text.includes("ERR_INVALID_PASSWORD")) {
    return "Incorrect password or corrupted vault metadata. Verify your password and try again.";
  }
  if (
    text.includes("ERR_VAULT_INTEGRITY_FAILED") ||
    text.includes("ERR_PROFILE_SWAP_DETECTED") ||
    text.includes("ERR_SPLIT_EPOCH_MISMATCH") ||
    text.includes("ERR_CIPHER_OPEN_FAILED")
  ) {
    return "Profile vault verification failed. Check that you entered the right password and that vault files are intact.";
  }
  if (text.includes("ERR_VAULT_ALREADY_OPEN")) {
    return "Another profile is currently active. Lock it before opening a different profile.";
  }

  return text.replace(/^ERR_[A-Z0-9_]+:\s*/i, "");
}

function ProfileAvatarBadge({ profile, size = "md" }) {
  const dimensions = size === "sm" ? "h-6 w-6 text-[10px]" : "h-11 w-11 text-sm";
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-mono font-bold text-white shadow-sm ${dimensions}`}
      style={{ backgroundColor: profile?.accent_color || "#0f766e" }}
      aria-hidden="true"
    >
      {profile?.initials || "PR"}
    </span>
  );
}

/**
 * Large rounded-square profile tile avatar used on the profile picker and unlock views.
 * Uses the profile photo URL if provided, falling back cleanly to profile initials.
 */
function ProfileTileAvatar({ profile, sizeClass = "h-28 w-28 sm:h-32 sm:w-32 md:h-36 md:w-36" }) {
  const [imgFailed, setImgFailed] = useState(false);
  const avatarSrc = profile?.avatar_url || profile?.avatarDataUrl || null;

  useEffect(() => {
    setImgFailed(false);
  }, [avatarSrc, profile?.id]);

  if (avatarSrc && !imgFailed) {
    return (
      <img
        src={avatarSrc}
        alt=""
        aria-hidden="true"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-2xl object-cover select-none`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} inline-flex items-center justify-center rounded-2xl font-sans text-2xl sm:text-3xl font-semibold tracking-tight text-white select-none`}
      style={{ backgroundColor: profile?.accent_color || "#0f766e" }}
      aria-hidden="true"
    >
      {profile?.initials || "PR"}
    </span>
  );
}

function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-neutral-100/90 dark:bg-white/[0.06] px-3 py-2.5 text-xs text-foreground"
    >
      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
      <span>{message}</span>
    </div>
  );
}

export function DesktopVaultGate({ children }) {
  const inTauri = isTauriWebView();

  const [theme, setTheme] = useState(() => readInitialTheme());
  const [backendStatus, setBackendStatus] = useState(() => ({
    status: inTauri ? "starting" : "error",
    message: inTauri
      ? null
      : "Encrypted local profiles are only available inside the RouteWise AI desktop window.",
  }));
  const [profiles, setProfiles] = useState([]);
  const [loadingProfiles, setLoadingProfiles] = useState(inTauri);
  const [unlockedProfile, setUnlockedProfile] = useState(null);
  const [headerAvatarUrl, setHeaderAvatarUrl] = useState(null);
  const headerAvatarUrlRef = useRef(null);

  const replaceHeaderAvatarUrl = useCallback((nextUrl) => {
    if (headerAvatarUrlRef.current && headerAvatarUrlRef.current.startsWith("blob:")) {
      URL.revokeObjectURL(headerAvatarUrlRef.current);
    }
    headerAvatarUrlRef.current = nextUrl;
    setHeaderAvatarUrl(nextUrl);
  }, []);

  // "select" | "unlock" | "create"
  const [view, setView] = useState("select");
  const [selectedProfileId, setSelectedProfileId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [locking, setLocking] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Ephemeral input states (cleared immediately on submission/navigation/unmount)
  const [createName, setCreateName] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [createConfirm, setCreateConfirm] = useState("");
  const [showCreatePw, setShowCreatePw] = useState(false);
  const [showCreateConfirm, setShowCreateConfirm] = useState(false);

  const [unlockPassword, setUnlockPassword] = useState("");
  const [showUnlockPw, setShowUnlockPw] = useState(false);

  const clearTransientInputs = useCallback(() => {
    setCreatePassword("");
    setCreateConfirm("");
    setUnlockPassword("");
    setShowCreatePw(false);
    setShowCreateConfirm(false);
    setShowUnlockPw(false);
  }, []);

  useEffect(() => {
    if (!unlockedProfile) {
      applyDocumentTheme(theme);
    }
  }, [theme, unlockedProfile]);

  useEffect(() => () => {
    clearTransientInputs();
    replaceHeaderAvatarUrl(null);
  }, [clearTransientInputs, replaceHeaderAvatarUrl]);

  useEffect(() => {
    if (!inTauri || !unlockedProfile?.id) {
      replaceHeaderAvatarUrl(null);
      return undefined;
    }

    let cancelled = false;
    getProfileAvatarApi()
      .then((payload) => {
        if (!cancelled) {
          replaceHeaderAvatarUrl(avatarPayloadToObjectUrl(payload));
        }
      })
      .catch(() => {
        if (!cancelled) {
          replaceHeaderAvatarUrl(null);
        }
      });

    const handleProfileUpdated = (event) => {
      const updated = event?.detail;
      if (!updated) return;
      setUnlockedProfile((prev) =>
        prev
          ? {
              ...prev,
              display_name: updated.display_name || updated.name || prev.display_name,
              initials: updated.initials || prev.initials,
            }
          : prev
      );
    };

    const handleAvatarUpdated = (event) => {
      const payload = event?.detail;
      replaceHeaderAvatarUrl(avatarPayloadToObjectUrl(payload));
    };

    window.addEventListener("routewise:profile-updated", handleProfileUpdated);
    window.addEventListener("routewise:avatar-updated", handleAvatarUpdated);

    return () => {
      cancelled = true;
      window.removeEventListener("routewise:profile-updated", handleProfileUpdated);
      window.removeEventListener("routewise:avatar-updated", handleAvatarUpdated);
    };
  }, [inTauri, unlockedProfile?.id, replaceHeaderAvatarUrl]);

  const toggleGateTheme = () => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      if (typeof window !== "undefined") {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      }
      return next;
    });
  };

  const syncProfilesAndVault = useCallback(async () => {
    if (!inTauri) return;

    setLoadingProfiles(true);
    try {
      const [list, vaultStatus] = await Promise.all([listLocalProfiles(), getVaultStatus()]);
      const normalized = Array.isArray(list) ? list : [];
      setProfiles(normalized);

      if (vaultStatus?.unlocked && vaultStatus?.active_profile_id) {
        const active =
          normalized.find((p) => p.id === vaultStatus.active_profile_id) || {
            id: vaultStatus.active_profile_id,
            display_name: "Local Profile",
            initials: "LP",
            accent_color: "#0f766e",
          };
        setUnlockedProfile(active);
      } else {
        setUnlockedProfile(null);
        setView((prev) => {
          if (normalized.length === 0) return "create";
          return prev === "unlock" || prev === "create" ? prev : "select";
        });
      }
    } catch (err) {
      setErrorMsg(formatVaultError(err));
    } finally {
      setLoadingProfiles(false);
    }
  }, [inTauri]);

  useEffect(() => {
    if (!inTauri) return undefined;

    let cancelled = false;
    let pollTimer = null;

    async function refreshBackend() {
      try {
        const status = await getBackendStatus();
        if (cancelled || !status) return;
        setBackendStatus(status);
        if (status.status === "ready") {
          if (pollTimer) {
            window.clearInterval(pollTimer);
            pollTimer = null;
          }
          await syncProfilesAndVault();
        }
      } catch (err) {
        if (!cancelled) {
          setBackendStatus({
            status: "error",
            message: formatVaultError(err),
          });
        }
      }
    }

    const unsubscribe = subscribeDesktopEvents({
      onBackendReady: (status) => {
        if (cancelled) return;
        setBackendStatus(status);
        setErrorMsg(null);
        syncProfilesAndVault();
      },
      onBackendError: (message) => {
        if (cancelled) return;
        setBackendStatus({
          status: "error",
          message: formatVaultError(message),
        });
        setUnlockedProfile(null);
        clearTransientInputs();
      },
      onProfileLocked: () => {
        if (cancelled) return;
        setTheme(readInitialTheme());
        setUnlockedProfile(null);
        setSelectedProfileId(null);
        setUnlockPassword("");
        setShowUnlockPw(false);
        setErrorMsg(null);
        if (typeof window !== "undefined") {
          window.location.hash = "#/";
        }
        syncProfilesAndVault();
      },
    });

    refreshBackend();
    pollTimer = window.setInterval(refreshBackend, 300);

    return () => {
      cancelled = true;
      if (pollTimer) window.clearInterval(pollTimer);
      unsubscribe();
    };
  }, [inTauri, syncProfilesAndVault, clearTransientInputs]);

  const handleRetryBackend = async () => {
    setErrorMsg(null);
    setBackendStatus({ status: "starting", message: null });
    try {
      const status = await restartBackend();
      if (status) {
        setBackendStatus(status);
        if (status.status === "ready") {
          await syncProfilesAndVault();
        }
      }
    } catch (err) {
      setBackendStatus({
        status: "error",
        message: formatVaultError(err),
      });
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;

    const trimmedName = createName.trim();
    if (!trimmedName || trimmedName.length > 64) {
      setErrorMsg("Enter a profile name between 1 and 64 characters.");
      return;
    }
    if (createPassword.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }
    if (createPassword !== createConfirm) {
      setErrorMsg("Password and confirmation do not match.");
      return;
    }

    // Copy locally, then clear JS React state right before async IPC.
    const candidatePassword = createPassword;
    const candidateConfirm = createConfirm;
    setCreatePassword("");
    setCreateConfirm("");
    setShowCreatePw(false);
    setShowCreateConfirm(false);
    setErrorMsg(null);
    setBusy(true);

    try {
      const createdSession = await createLocalProfile({
        displayName: trimmedName,
        password: candidatePassword,
        confirmPassword: candidateConfirm,
      });

      const list = await listLocalProfiles().catch(() => []);
      if (Array.isArray(list) && list.length > 0) {
        setProfiles(list);
      }

      setCreateName("");
      if (typeof window !== "undefined") {
        window.location.hash = "#/";
      }
      setUnlockedProfile(createdSession.profile);
      setView("select");
    } catch (err) {
      setErrorMsg(formatVaultError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockSubmit = async (e) => {
    e.preventDefault();
    if (busy || !selectedProfileId) return;
    if (!unlockPassword) {
      setErrorMsg("Enter your profile password to unlock.");
      return;
    }

    const candidatePassword = unlockPassword;
    setUnlockPassword("");
    setShowUnlockPw(false);
    setErrorMsg(null);
    setBusy(true);

    try {
      await unlockLocalProfile({
        profileId: selectedProfileId,
        password: candidatePassword,
      });

      const updatedList = await listLocalProfiles().catch(() => profiles);
      const safeList = Array.isArray(updatedList) ? updatedList : profiles;
      setProfiles(safeList);
      const active =
        safeList.find((p) => p.id === selectedProfileId) ||
        profiles.find((p) => p.id === selectedProfileId);

      if (typeof window !== "undefined") {
        window.location.hash = "#/";
      }
      setUnlockedProfile(
        active || {
          id: selectedProfileId,
          display_name: "Local Profile",
          initials: "LP",
          accent_color: "#0f766e",
        }
      );
      setSelectedProfileId(null);
      setView("select");
    } catch (err) {
      setErrorMsg(formatVaultError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLockProfile = async () => {
    if (locking) return;
    setLocking(true);
    setErrorMsg(null);
    clearTransientInputs();
    try {
      await lockActiveProfile();
      setTheme(readInitialTheme());
      setUnlockedProfile(null);
      setSelectedProfileId(null);
      setView("select");
      if (typeof window !== "undefined") {
        window.location.hash = "#/";
      }
      await syncProfilesAndVault();
    } catch (err) {
      setTheme(readInitialTheme());
      setUnlockedProfile(null);
      setErrorMsg(formatVaultError(err));
    } finally {
      setLocking(false);
    }
  };

  if (unlockedProfile) {
    return (
      <div className="relative min-h-screen w-full">
        {/* Desktop-only top-left active profile + lock trigger aligned with Navbar */}
        <div
          className="fixed top-5 sm:top-6 left-3 sm:left-6 md:left-8 z-50 flex h-11 items-center gap-2 rounded-full glass-border spotlight-nav-bg spotlight-nav-shadow pl-2 pr-3 pointer-events-auto"
          role="region"
          aria-label="Active Local Profile"
        >
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.location.hash = "#/profile";
              }
            }}
            className="inline-flex items-center gap-2 rounded-full pr-1 hover:opacity-85 transition-opacity cursor-pointer"
            title="Open Profile Settings"
          >
            {headerAvatarUrl ? (
              <img
                src={headerAvatarUrl}
                alt={unlockedProfile.display_name}
                className="h-6 w-6 shrink-0 rounded-full object-cover shadow-sm"
              />
            ) : (
              <ProfileAvatarBadge profile={unlockedProfile} size="sm" />
            )}
            <span className="hidden md:inline max-w-[140px] truncate text-xs font-semibold text-foreground">
              {unlockedProfile.display_name}
            </span>
          </button>
          <span className="hidden md:inline h-3.5 w-px bg-neutral-300 dark:bg-white/15" />
          <button
            type="button"
            onClick={handleLockProfile}
            disabled={locking}
            className="inline-flex items-center gap-1.5 rounded-full px-1.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Lock active profile"
            title="Lock Profile"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{locking ? "Locking..." : "Lock"}</span>
          </button>
        </div>

        <div key={unlockedProfile.id}>{children}</div>
      </div>
    );
  }

  const selectedProfile = profiles.find((p) => p.id === selectedProfileId) || null;
  const showCreateScreen = profiles.length === 0 || view === "create";
  const showUnlockScreen = profiles.length > 0 && view === "unlock" && selectedProfile !== null;

  return (
    <div
      className="relative min-h-screen w-full flex flex-col items-center justify-center px-6 py-12 sm:px-10 transition-colors duration-300"
      style={{ backgroundColor: "var(--bg)", color: "var(--fg)" }}
    >
      {/* Top-right theme toggle matching main app */}
      <button
        type="button"
        onClick={toggleGateTheme}
        className="fixed top-5 sm:top-6 right-3 sm:right-6 md:right-8 z-50 flex h-11 w-11 items-center justify-center rounded-full glass-border spotlight-nav-bg spotlight-nav-shadow transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        title={theme === "dark" ? "Light mode" : "Dark mode"}
      >
        {theme === "dark" ? (
          <Sun className="h-4 w-4 text-amber-400" />
        ) : (
          <Moon className="h-4 w-4 text-neutral-600" />
        )}
      </button>

      {backendStatus.status === "starting" || backendStatus.status === "stopped" || loadingProfiles ? (
        <div className="flex flex-col items-center justify-center py-10 text-center space-y-3">
          <div className="size-7 rounded-full border-2 border-neutral-300 dark:border-white/20 border-t-foreground animate-spin" />
          <p className="text-sm font-medium text-muted-foreground">
            Starting RouteWise AI...
          </p>
        </div>
      ) : backendStatus.status === "error" ? (
        <div className="w-full max-w-xs sm:max-w-sm space-y-5 text-center">
          <div className="mx-auto size-11 rounded-2xl border border-neutral-200 dark:border-white/10 bg-secondary flex items-center justify-center">
            <AlertCircle className="h-5 w-5 text-foreground" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Local Engine Unavailable
            </h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {backendStatus.message || "The local sidecar stopped unexpectedly."}
            </p>
          </div>
          {inTauri && (
            <Button
              type="button"
              onClick={handleRetryBackend}
              className="w-full"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Retry Startup</span>
            </Button>
          )}
        </div>
      ) : showUnlockScreen ? (
        <form onSubmit={handleUnlockSubmit} className="w-full max-w-xs sm:max-w-sm space-y-6" noValidate>
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={() => {
                clearTransientInputs();
                setErrorMsg(null);
                setSelectedProfileId(null);
                setView("select");
              }}
              disabled={busy}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
          </div>

          <div className="flex flex-col items-center text-center gap-3.5">
            <div className="rounded-2xl overflow-hidden border border-black/10 dark:border-white/15 shadow-sm">
              <ProfileTileAvatar
                profile={selectedProfile}
                sizeClass="h-28 w-28 sm:h-32 sm:w-32"
              />
            </div>
            <h1 className="w-full truncate text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
              {selectedProfile.display_name}
            </h1>
          </div>

          <ErrorBanner message={errorMsg} />

          <div className="space-y-4">
            <div className="relative">
              <label htmlFor="desktop-unlock-password" className="sr-only">
                Password
              </label>
              <Input
                id="desktop-unlock-password"
                type={showUnlockPw ? "text" : "password"}
                value={unlockPassword}
                onChange={(e) => setUnlockPassword(e.target.value)}
                placeholder="Password"
                autoComplete="current-password"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                autoFocus
                disabled={busy}
                className="h-10 pr-10 font-sans"
              />
              <button
                type="button"
                onClick={() => setShowUnlockPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                aria-label={showUnlockPw ? "Hide password" : "Show password"}
                tabIndex={-1}
              >
                {showUnlockPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <Button type="submit" disabled={busy} className="w-full h-10">
              {busy ? "Unlocking..." : "Unlock"}
            </Button>
          </div>
        </form>
      ) : showCreateScreen ? (
        <form onSubmit={handleCreateSubmit} className="w-full max-w-xs sm:max-w-sm space-y-6" noValidate>
          {profiles.length > 0 && (
            <div className="flex items-center justify-start">
              <button
                type="button"
                onClick={() => {
                  clearTransientInputs();
                  setCreateName("");
                  setErrorMsg(null);
                  setView("select");
                }}
                disabled={busy}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            </div>
          )}

          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground text-center">
            Create Profile
          </h1>

          <ErrorBanner message={errorMsg} />

          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="desktop-profile-name"
                className="block text-xs font-medium text-muted-foreground"
              >
                Display name
              </label>
              <Input
                id="desktop-profile-name"
                type="text"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="Name"
                maxLength={64}
                autoComplete="off"
                spellCheck={false}
                autoFocus
                disabled={busy}
                className="h-10 font-sans"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="desktop-create-password"
                className="block text-xs font-medium text-muted-foreground"
              >
                Password
              </label>
              <div className="relative">
                <Input
                  id="desktop-create-password"
                  type={showCreatePw ? "text" : "password"}
                  value={createPassword}
                  onChange={(e) => setCreatePassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                  spellCheck={false}
                  autoCapitalize="none"
                  autoCorrect="off"
                  disabled={busy}
                  className="h-10 pr-10 font-sans"
                />
                <button
                  type="button"
                  onClick={() => setShowCreatePw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label={showCreatePw ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  {showCreatePw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="desktop-confirm-password"
                className="block text-xs font-medium text-muted-foreground"
              >
                Confirm password
              </label>
              <div className="relative">
                <Input
                  id="desktop-confirm-password"
                  type={showCreateConfirm ? "text" : "password"}
                  value={createConfirm}
                  onChange={(e) => setCreateConfirm(e.target.value)}
                  placeholder="Confirm password"
                  autoComplete="new-password"
                  spellCheck={false}
                  autoCapitalize="none"
                  autoCorrect="off"
                  disabled={busy}
                  className="h-10 pr-10 font-sans"
                />
                <button
                  type="button"
                  onClick={() => setShowCreateConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label={showCreateConfirm ? "Hide password confirmation" : "Show password confirmation"}
                  tabIndex={-1}
                >
                  {showCreateConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          <Button type="submit" disabled={busy} className="w-full h-10">
            {busy ? "Creating Profile..." : "Create Profile"}
          </Button>
        </form>
      ) : (
        <div className="w-full max-w-4xl flex flex-col items-center space-y-10 sm:space-y-12">
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground text-center">
            Who&apos;s using RouteWise?
          </h1>

          {errorMsg && (
            <div className="w-full max-w-md">
              <ErrorBanner message={errorMsg} />
            </div>
          )}

          <div
            className="w-full flex flex-wrap items-start justify-center gap-6 sm:gap-8 md:gap-9"
            role="list"
            aria-label="Profiles"
          >
            {profiles.map((profile) => (
              <button
                key={profile.id}
                type="button"
                role="listitem"
                onClick={() => {
                  clearTransientInputs();
                  setErrorMsg(null);
                  setSelectedProfileId(profile.id);
                  setView("unlock");
                }}
                className="group w-28 sm:w-32 md:w-36 flex flex-col items-center gap-3 cursor-pointer focus-visible:outline-none"
              >
                <div className="rounded-2xl overflow-hidden border border-black/10 dark:border-white/15 transition-all duration-200 ease-out group-hover:scale-[1.04] group-hover:border-black/45 dark:group-hover:border-white/75 group-focus-visible:scale-[1.04] group-focus-visible:ring-2 group-focus-visible:ring-foreground">
                  <ProfileTileAvatar
                    profile={profile}
                    sizeClass="h-28 w-28 sm:h-32 sm:w-32 md:h-36 md:w-36"
                  />
                </div>
                <span className="w-full truncate text-center text-sm sm:text-base font-medium text-muted-foreground group-hover:text-foreground group-focus-visible:text-foreground transition-colors duration-200">
                  {profile.display_name}
                </span>
              </button>
            ))}

            <button
              type="button"
              role="listitem"
              onClick={() => {
                clearTransientInputs();
                setCreateName("");
                setErrorMsg(null);
                setView("create");
              }}
              className="group w-28 sm:w-32 md:w-36 flex flex-col items-center gap-3 cursor-pointer focus-visible:outline-none"
            >
              <div className="h-28 w-28 sm:h-32 sm:w-32 md:h-36 md:w-36 rounded-2xl border border-neutral-300/80 dark:border-white/15 bg-neutral-100/70 dark:bg-white/[0.04] flex items-center justify-center text-muted-foreground transition-all duration-200 ease-out group-hover:scale-[1.04] group-hover:border-black/45 dark:group-hover:border-white/75 group-hover:bg-neutral-200/70 dark:group-hover:bg-white/[0.08] group-hover:text-foreground group-focus-visible:scale-[1.04] group-focus-visible:ring-2 group-focus-visible:ring-foreground">
                <Plus className="h-10 w-10 sm:h-11 sm:w-11 stroke-[1.5]" />
              </div>
              <span className="w-full truncate text-center text-sm sm:text-base font-medium text-muted-foreground group-hover:text-foreground group-focus-visible:text-foreground transition-colors duration-200">
                Add Profile
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
export default DesktopVaultGate;
