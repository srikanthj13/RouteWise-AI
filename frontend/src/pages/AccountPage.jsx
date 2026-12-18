import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Camera,
  CheckCircle2,
  Lock,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Button } from "@/components/ui/button";

function formatProfileError(err, fallback) {
  const text = String(err?.message || err || "").trim();
  if (!text) return fallback;
  if (text.includes("ERR_DUPLICATE_PROFILE_NAME")) {
    return "Another local profile already uses this display name. Choose a unique name.";
  }
  return text.replace(/^ERR_[A-Z0-9_]+:\s*/i, "");
}

function AccountPage() {
  const {
    user,
    avatarUrl,
    loading,
    refreshProfile,
    updateProfile,
    uploadProfilePhoto,
    deleteProfile,
    lockProfile,
    savedTrips,
  } = useAuth();

  // ── Profile Form State ──
  const [displayName, setDisplayName] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(null);
  const [profileError, setProfileError] = useState(null);

  // ── Photo Upload State ──
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState(null);
  const [photoSuccess, setPhotoSuccess] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const fileInputRef = useRef(null);

  // ── Lock Action State ──
  const [locking, setLocking] = useState(false);

  // ── Profile Deletion Modal State ──
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  useEffect(() => {
    if (user) {
      setDisplayName(user.display_name || user.name || "");
    }
  }, [user]);

  async function handleSaveProfile(e) {
    if (e) e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    const cleanName = displayName.trim();
    if (!cleanName || cleanName.length > 64) {
      setProfileError("Profile display name must be between 1 and 64 characters.");
      return;
    }

    setProfileSaving(true);
    try {
      await updateProfile({ display_name: cleanName });
      setProfileSuccess("Profile display name updated successfully.");
      setTimeout(() => setProfileSuccess(null), 4000);
    } catch (err) {
      setProfileError(formatProfileError(err, "Failed to update profile display name."));
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePhotoSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError(null);
    setPhotoSuccess(null);

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError("The selected photo exceeds the 5 MB limit. Please select a smaller image.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (file.type && !validTypes.includes(file.type.toLowerCase())) {
      setPhotoError("Unsupported image format. Allowed formats: JPG, JPEG, PNG, or WebP.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      setPhotoPreview(uploadEvent.target?.result || null);
    };
    reader.readAsDataURL(file);

    setPhotoUploading(true);
    try {
      await uploadProfilePhoto(file);
      setPhotoPreview(null);
      setPhotoSuccess("Profile photo encrypted and updated successfully.");
      setTimeout(() => setPhotoSuccess(null), 4000);
    } catch (err) {
      setPhotoPreview(null);
      setPhotoError(formatProfileError(err, "Failed to upload photo. Please try again."));
    } finally {
      setPhotoUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleLockProfile() {
    if (locking) return;
    setLocking(true);
    try {
      await lockProfile();
    } catch (err) {
      setProfileError(formatProfileError(err, "Failed to lock local profile."));
      setLocking(false);
    }
  }

  async function handleConfirmDeleteProfile() {
    if (deleteConfirmationText.trim() !== "DELETE") {
      setDeleteError("Please type DELETE explicitly to confirm permanent profile deletion.");
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteProfile(deleteConfirmationText.trim());
      setShowDeleteModal(false);
    } catch (err) {
      setDeleteError(formatProfileError(err, "Failed to delete profile. Please try again."));
      setIsDeleting(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen w-full px-4 sm:px-6 lg:px-8 pt-20 pb-16 bg-transparent transition-colors duration-300 flex flex-col justify-center items-center">
        <div className="w-full max-w-5xl 2xl:max-w-6xl mx-auto my-auto">
          <div className="w-full rounded-3xl border border-neutral-200/60 bg-white/65 p-10 sm:p-16 backdrop-blur-2xl dark:border-white/10 dark:bg-black/55 shadow-[0_30px_80px_rgba(0,0,0,0.06)] dark:shadow-[0_30px_90px_rgba(0,0,0,0.7)] flex min-h-64 flex-col items-center justify-center text-center">
            <div className="size-8 rounded-full border-2 border-neutral-400 border-t-foreground animate-spin mb-3" />
            <p className="text-sm font-medium text-muted-foreground">
              Loading your encrypted local profile...
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen w-full px-4 sm:px-6 lg:px-8 pt-20 pb-16 bg-transparent transition-colors duration-300 flex flex-col justify-center items-center">
        <div className="w-full max-w-md mx-auto my-auto">
          <div className="rounded-3xl border border-neutral-200/60 bg-white/65 p-8 sm:p-10 backdrop-blur-2xl dark:border-white/10 dark:bg-black/55 shadow-[0_30px_80px_rgba(0,0,0,0.06)] dark:shadow-[0_30px_90px_rgba(0,0,0,0.7)] text-center space-y-4">
            <div className="mx-auto size-12 rounded-2xl bg-secondary/80 flex items-center justify-center">
              <AlertCircle className="size-6 text-foreground" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                Unable to Load Active Profile
              </h1>
              <p className="text-xs text-muted-foreground leading-relaxed">
                The unlocked local profile could not be read from your encrypted vault. Retry loading or return to the profile selector.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Button type="button" onClick={refreshProfile} className="flex-1 cursor-pointer">
                <RotateCcw className="size-3.5" />
                <span>Retry</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleLockProfile}
                disabled={locking}
                className="flex-1 cursor-pointer"
              >
                <Lock className="size-3.5" />
                <span>{locking ? "Locking..." : "Switch Profile"}</span>
              </Button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const resolvedName = user.display_name || user.name || "Local Profile";
  const userInitials = (() => {
    if (user.initials) return user.initials;
    const parts = resolvedName.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return (parts[0] || "LP").slice(0, 2).toUpperCase();
  })();

  const avatarSrc = photoPreview || avatarUrl;

  return (
    <main className="min-h-screen w-full px-4 sm:px-6 lg:px-8 pt-20 pb-16 bg-transparent transition-colors duration-300 flex flex-col justify-center items-center">
      <div className="w-full max-w-5xl 2xl:max-w-6xl mx-auto my-auto flex flex-col justify-center space-y-4">
        {/* Top Quick Action Bar */}
        <div className="flex justify-between items-center w-full px-1">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Local Profile Vault
          </span>
          <button
            type="button"
            onClick={handleLockProfile}
            disabled={locking}
            className="inline-flex items-center gap-2 rounded-xl border border-sidebar-border bg-background/80 hover:bg-neutral-100 dark:hover:bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-foreground transition active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            <Lock className="size-3.5" />
            <span>{locking ? "Locking..." : "Lock & Switch Profile"}</span>
          </button>
        </div>

        {/* Main Large Translucent Glass Container */}
        <div className="w-full rounded-3xl border border-neutral-200/60 bg-white/65 p-6 sm:p-10 lg:p-12 backdrop-blur-2xl transition-colors duration-300 dark:border-white/10 dark:bg-black/55 shadow-[0_30px_80px_rgba(0,0,0,0.06)] dark:shadow-[0_30px_90px_rgba(0,0,0,0.7)] space-y-10">
          {/* ── SECTION A: PROFILE HEADER ────────────────────────────────────── */}
          <section className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-8 border-b border-sidebar-border/60">
            {/* Avatar with Upload Hover Badge */}
            <div className="relative group shrink-0">
              <div className="size-24 sm:size-28 rounded-full border border-neutral-300 dark:border-neutral-700 p-1 shadow-md overflow-hidden bg-background">
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={resolvedName}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full rounded-full text-white flex items-center justify-center font-mono text-2xl sm:text-3xl font-black"
                    style={{ backgroundColor: user.accent_color || "#0f766e" }}
                  >
                    {userInitials}
                  </div>
                )}
              </div>

              {/* Hidden File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/jpg"
                className="hidden"
                onChange={handlePhotoSelected}
              />

              {/* Change Photo Trigger Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={photoUploading}
                className="absolute bottom-0 right-0 rounded-full p-2 bg-foreground text-background shadow-lg hover:scale-110 active:scale-95 transition cursor-pointer disabled:opacity-50"
                title="Change profile photo"
                aria-label="Change profile photo"
              >
                <Camera className="size-4" />
              </button>
            </div>

            {/* Profile Bio and Meta */}
            <div className="flex-1 text-center sm:text-left space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                {resolvedName}
              </h1>
              <p className="inline-flex items-center justify-center sm:justify-start gap-1.5 text-xs font-mono font-medium text-muted-foreground">
                <ShieldCheck className="size-3.5" />
                <span>Encrypted Local Profile &bull; Offline Vault</span>
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={photoUploading}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground hover:underline underline-offset-4 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="size-3.5" />
                  <span>
                    {photoUploading
                      ? "Encrypting & Uploading..."
                      : avatarSrc
                      ? "Change Profile Photo"
                      : "Upload Profile Photo"}
                  </span>
                </button>
                <span className="text-xs text-muted-foreground">
                  • Max 5 MB (JPG, PNG, WebP)
                </span>
              </div>

              {photoError && (
                <p className="pt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {photoError}
                </p>
              )}
              {photoSuccess && (
                <p className="pt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {photoSuccess}
                </p>
              )}
            </div>
          </section>

          {/* ── SECTION B: PROFILE DISPLAY NAME ──────────────────────────────── */}
          <section className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-foreground tracking-tight">
                Profile Details
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Update the display name for this local profile. Changes appear across your unlocked workspace and the desktop profile selector.
              </p>
            </div>

            {profileError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs font-medium text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>{profileError}</span>
              </div>
            )}

            {profileSuccess && (
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                <span>{profileSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label
                  htmlFor="profile-display-name"
                  className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5"
                >
                  Profile Display Name
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  maxLength={64}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Personal Travel"
                  className="w-full rounded-xl border border-neutral-300 bg-white/80 px-4 py-2.5 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:border-white/15 dark:bg-white/5 dark:focus:border-white dark:focus:ring-white transition"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Local Storage Isolation
                  </label>
                  <span className="flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                    <Lock className="size-3" />
                    <span>Protected on this device</span>
                  </span>
                </div>
                <input
                  type="text"
                  value="Isolated SQLCipher 4 vault + XChaCha20-Poly1305 encrypted profile photos"
                  disabled
                  readOnly
                  className="w-full rounded-xl border border-sidebar-border bg-neutral-100/60 px-4 py-2.5 text-xs sm:text-sm font-mono text-muted-foreground cursor-not-allowed dark:bg-neutral-900/60"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <Button
                  type="submit"
                  disabled={profileSaving}
                  variant="default"
                  size="sm"
                  className="text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <Save className="size-3.5" />
                  <span>{profileSaving ? "Saving Changes..." : "Save Changes"}</span>
                </Button>
              </div>
            </form>
          </section>

          {/* ── SECTION C: SAVED TRIPS SHORTCUT ─────────────────────────────── */}
          <section className="rounded-2xl border border-sidebar-border/80 bg-background/50 p-6 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <Bookmark className="size-4 text-neutral-950 dark:text-white" />
                <h3 className="text-base font-bold text-foreground tracking-tight">
                  Your Saved Trips
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {savedTrips && savedTrips.length > 0
                  ? `You have ${savedTrips.length} saved journey${savedTrips.length > 1 ? "s" : ""} encrypted inside this profile.`
                  : "No saved journeys yet. Explore transit routes and bookmark your favorites."}
              </p>
            </div>

            <Link to="/saved-trips">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs sm:text-sm font-semibold shrink-0 cursor-pointer"
              >
                <span>View Saved Trips</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </section>

          {/* ── SECTION D: DANGER ZONE / PROFILE DELETION ────────────────────── */}
          <section className="pt-6 border-t border-rose-500/20">
            <div className="rounded-2xl border border-rose-300/40 bg-rose-50/40 dark:border-rose-900/30 dark:bg-rose-950/20 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-rose-800 dark:text-rose-300">
                  Delete Profile
                </h3>
                <p className="text-xs text-rose-700/80 dark:text-rose-400/80 leading-relaxed max-w-xl">
                  Permanently delete this local profile, its encrypted database, profile photos, saved trips, itineraries, and all associated local data on this device. Other local profiles will not be affected. This action cannot be undone.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmationText("");
                  setDeleteError(null);
                  setShowDeleteModal(true);
                }}
                className="rounded-xl border border-rose-300 bg-rose-100/80 px-4 py-2 text-xs font-bold text-rose-900 hover:bg-rose-200 dark:border-rose-800 dark:bg-rose-900/40 dark:text-rose-200 dark:hover:bg-rose-900/70 transition shrink-0 cursor-pointer"
              >
                Delete Profile
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* ── DELETE PROFILE CONFIRMATION MODAL ──────────────────────────────── */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-md rounded-3xl border border-rose-200/50 bg-white p-6 sm:p-8 dark:border-rose-900/50 dark:bg-neutral-950 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                <AlertTriangle className="size-5" />
                <h3 className="text-lg font-bold">Delete Profile Permanently</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="rounded-lg p-1 text-muted-foreground hover:text-foreground transition cursor-pointer"
                aria-label="Close confirmation dialog"
              >
                <X className="size-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              This will permanently delete the local profile{" "}
              <strong className="text-foreground">{resolvedName}</strong>, including its encrypted SQLCipher database, encrypted profile photos, saved journeys, itineraries, route cache, and associated local data. Other profiles on this device will remain untouched.
            </p>

            <div className="rounded-xl bg-neutral-100 p-3 text-xs text-muted-foreground dark:bg-neutral-900">
              To confirm, please type <strong className="text-foreground font-mono">DELETE</strong> below:
            </div>

            <input
              type="text"
              value={deleteConfirmationText}
              onChange={(e) => setDeleteConfirmationText(e.target.value)}
              placeholder="Type DELETE to confirm"
              disabled={isDeleting}
              className="w-full rounded-xl border border-neutral-300 bg-transparent px-4 py-2.5 font-mono text-sm font-bold text-foreground focus:border-rose-500 focus:outline-none focus:ring-1 focus:ring-rose-500 dark:border-neutral-800"
            />

            {deleteError && (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {deleteError}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="rounded-xl border border-sidebar-border px-4 py-2 text-xs font-semibold text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-900 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteProfile}
                disabled={isDeleting || deleteConfirmationText.trim() !== "DELETE"}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-40 transition cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                <span>{isDeleting ? "Deleting..." : "Permanently Delete"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default AccountPage;
