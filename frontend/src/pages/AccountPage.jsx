import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Camera,
  CheckCircle2,
  Lock,
  LogOut,
  Save,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Button } from "@/components/ui/button";

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
const BACKEND_BASE = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(
  /\/api\/v1\/?$/,
  ""
);

function getAvatarUrl(url) {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `${BACKEND_BASE}${url.startsWith("/") ? "" : "/"}${url}`;
}

function AccountPage() {
  const {
    user,
    isAuthenticated,
    requestOtp,
    resendOtp,
    loginWithOtp,
    logout,
    updateProfile,
    uploadProfilePhoto,
    deleteAccount,
    savedTrips,
  } = useAuth();

  const navigate = useNavigate();

  // ── Unauthenticated Sign-in State ──
  const [email, setEmail] = useState("");
  const [step, setStep] = useState("email"); // "email" | "otp"
  const [otpCode, setOtpCode] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [authSuccess, setAuthSuccess] = useState(null);
  const otpInputRef = useRef(null);

  // ── Profile Form State ──
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(null);
  const [profileError, setProfileError] = useState(null);

  // ── Photo Upload State ──
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState(null);
  const [photoSuccess, setPhotoSuccess] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const fileInputRef = useRef(null);

  // ── Account Deletion Modal State ──
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // Populate editable fields whenever user profile loads
  useEffect(() => {
    if (user) {
      if (user.first_name || user.last_name) {
        setFirstName(user.first_name || "");
        setLastName(user.last_name || "");
      } else if (user.name) {
        const parts = user.name.trim().split(" ");
        setFirstName(parts[0] || "");
        setLastName(parts.slice(1).join(" ") || "");
      }
    }
  }, [user]);

  // Focus OTP input on step change
  useEffect(() => {
    if (step === "otp" && otpInputRef.current) {
      otpInputRef.current.focus();
    }
  }, [step]);

  // Handle Send Verification Code
  async function handleSendOtp(e) {
    if (e) e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setAuthError("Please enter your Gmail address.");
      return;
    }

    if (!GMAIL_REGEX.test(cleanEmail)) {
      setAuthError("Please enter a valid Gmail address (e.g. yourname@gmail.com).");
      return;
    }

    setAuthLoading(true);
    try {
      const res = await requestOtp(cleanEmail);
      setStep("otp");
      setAuthSuccess(res.message || "Verification code dispatched to your Gmail.");
    } catch (err) {
      setAuthError(err.message || "Failed to send verification code. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  }

  // Handle Resend Verification Code
  async function handleResendOtp() {
    setAuthError(null);
    setAuthSuccess(null);
    setAuthLoading(true);
    try {
      const res = await resendOtp(email.trim().toLowerCase());
      setAuthSuccess(res.message || "Fresh verification code sent to your Gmail.");
    } catch (err) {
      setAuthError(err.message || "Please wait for cooldown before requesting a new code.");
    } finally {
      setAuthLoading(false);
    }
  }

  // Handle Verify Code
  async function handleVerifyOtp(e) {
    if (e) e.preventDefault();
    setAuthError(null);

    const cleanOtp = otpCode.trim();
    if (!cleanOtp || cleanOtp.length !== 6) {
      setAuthError("Please enter the complete 6-digit verification code.");
      return;
    }

    setAuthLoading(true);
    try {
      await loginWithOtp(email.trim().toLowerCase(), cleanOtp);
      setStep("email");
      setEmail("");
      setOtpCode("");
    } catch (err) {
      setAuthError(err.message || "Invalid or expired verification code.");
    } finally {
      setAuthLoading(false);
    }
  }

  // Handle Profile Information Update
  async function handleSaveProfile(e) {
    if (e) e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();

    if (!cleanFirst && !cleanLast) {
      setProfileError("Please enter at least a first name or last name.");
      return;
    }

    setProfileSaving(true);
    try {
      await updateProfile({
        first_name: cleanFirst,
        last_name: cleanLast,
        name: `${cleanFirst} ${cleanLast}`.trim(),
      });
      setProfileSuccess("Personal details updated successfully.");
      setTimeout(() => setProfileSuccess(null), 4000);
    } catch (err) {
      setProfileError(err.message || "Failed to save profile changes.");
    } finally {
      setProfileSaving(false);
    }
  }

  // Handle Profile Photo Selection & Upload
  async function handlePhotoSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError(null);
    setPhotoSuccess(null);

    // Validate size (max 5 MB)
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError("The selected photo exceeds the 5 MB limit. Please select a smaller image.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    // Validate type
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setPhotoError("Unsupported image format. Allowed formats: JPG, JPEG, PNG, or WebP.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    // Create local preview immediately
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      setPhotoPreview(uploadEvent.target?.result);
    };
    reader.readAsDataURL(file);

    setPhotoUploading(true);
    try {
      await uploadProfilePhoto(file);
      setPhotoSuccess("Profile photo updated successfully.");
      setTimeout(() => setPhotoSuccess(null), 4000);
    } catch (err) {
      setPhotoError(err.message || "Failed to upload photo. Please try again.");
      setPhotoPreview(null);
    } finally {
      setPhotoUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  // Handle Account Deletion
  async function handleConfirmDeleteAccount() {
    if (deleteConfirmationText !== "DELETE") {
      setDeleteError("Please type DELETE to confirm permanent account deletion.");
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount();
      setShowDeleteModal(false);
      navigate("/account");
    } catch (err) {
      setDeleteError(err.message || "Failed to delete account. Please try again.");
      setIsDeleting(false);
    }
  }

  // User initials for clean default avatar fallback
  const userInitials = (() => {
    if (!user) return "U";
    if (user.first_name && user.last_name) {
      return `${user.first_name[0]}${user.last_name[0]}`.toUpperCase();
    }
    if (user.name) {
      const parts = user.name.trim().split(" ");
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return parts[0].slice(0, 2).toUpperCase();
    }
    return user.email.slice(0, 2).toUpperCase();
  })();

  const avatarSrc = photoPreview || getAvatarUrl(user?.avatar_url);

  // ═════════════════════════════════════════════════════════════════════════════
  // 1. AUTHENTICATED USER DASHBOARD VIEW
  // Reuses the exact translucent blue glass container from Booking & Saved Trips
  // ═════════════════════════════════════════════════════════════════════════════
  if (isAuthenticated && user) {
    return (
      <main className="min-h-screen w-full px-4 sm:px-6 lg:px-8 pt-20 pb-16 bg-transparent transition-colors duration-300 flex flex-col justify-center items-center">
        <div className="w-full max-w-5xl 2xl:max-w-6xl mx-auto my-auto flex flex-col justify-center space-y-4">
          {/* Top Quick Action Bar */}
          <div className="flex justify-end items-center w-full px-1">
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 rounded-xl border border-sidebar-border bg-background/80 hover:bg-neutral-100 dark:hover:bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-foreground transition active:scale-[0.98] cursor-pointer"
            >
              <LogOut className="size-3.5" />
              <span>Sign Out</span>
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
                      alt={user.name || "User Avatar"}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-neutral-950 text-neutral-50 dark:bg-neutral-100 dark:text-neutral-950 flex items-center justify-center font-mono text-2xl sm:text-3xl font-black">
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
                  title="Change profile picture"
                  aria-label="Change profile picture"
                >
                  <Camera className="size-4" />
                </button>
              </div>

              {/* User Bio and Meta */}
              <div className="flex-1 text-center sm:text-left space-y-1.5">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  {user.name || "Traveler"}
                </h1>
                <p className="text-sm font-medium text-muted-foreground break-all">
                  {user.email}
                </p>

                <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={photoUploading}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground hover:underline underline-offset-4 cursor-pointer"
                  >
                    <Upload className="size-3.5" />
                    <span>{photoUploading ? "Uploading..." : "Upload New Photo"}</span>
                  </button>
                  <span className="text-xs text-muted-foreground">• Max 5 MB (JPG, PNG, WebP)</span>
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

            {/* ── SECTION B: PERSONAL INFORMATION ─────────────────────────────── */}
            <section className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-foreground tracking-tight">
                  Personal Information
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Update your display name across RouteWise AI bookings and saved itineraries.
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
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="e.g. John"
                      className="w-full rounded-xl border border-neutral-300 bg-white/80 px-4 py-2.5 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:border-white/15 dark:bg-white/5 dark:focus:border-white dark:focus:ring-white transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="e.g. Doe"
                      className="w-full rounded-xl border border-neutral-300 bg-white/80 px-4 py-2.5 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:border-white/15 dark:bg-white/5 dark:focus:border-white dark:focus:ring-white transition"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Email Address
                    </label>
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                      <Lock className="size-3" />
                      <span>Primary authentication identifier (Read-only)</span>
                    </span>
                  </div>
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    readOnly
                    className="w-full rounded-xl border border-sidebar-border bg-neutral-100/60 px-4 py-2.5 text-sm font-mono text-muted-foreground cursor-not-allowed dark:bg-neutral-900/60"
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
                    ? `You have ${savedTrips.length} custom journey${savedTrips.length > 1 ? "s" : ""} saved to your profile.`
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

            {/* ── SECTION D: DANGER ZONE / ACCOUNT DELETION ────────────────────── */}
            <section className="pt-6 border-t border-rose-500/20">
              <div className="rounded-2xl border border-rose-300/40 bg-rose-50/40 dark:border-rose-900/30 dark:bg-rose-950/20 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-rose-800 dark:text-rose-300">
                    Delete Account
                  </h3>
                  <p className="text-xs text-rose-700/80 dark:text-rose-400/80 leading-relaxed max-w-xl">
                    Permanently delete your RouteWise AI account, saved journeys, active login sessions, and uploaded profile photos. This action cannot be undone.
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
                  Delete Account
                </button>
              </div>
            </section>
          </div>
        </div>

        {/* ── DELETE ACCOUNT CONFIRMATION MODAL ─────────────────────────────── */}
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
            <div className="relative w-full max-w-md rounded-3xl border border-rose-200/50 bg-white p-6 sm:p-8 dark:border-rose-900/50 dark:bg-neutral-950 shadow-2xl space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="size-5" />
                  <h3 className="text-lg font-bold">Delete Account Permanently</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="rounded-lg p-1 text-muted-foreground hover:text-foreground transition cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                This will immediately purge your account (<strong className="text-foreground">{user.email}</strong>), delete all your saved routes, and invalidate your sessions.
              </p>

              <div className="rounded-xl bg-neutral-100 p-3 text-xs text-muted-foreground dark:bg-neutral-900">
                To confirm, please type <strong className="text-foreground font-mono">DELETE</strong> below:
              </div>

              <input
                type="text"
                value={deleteConfirmationText}
                onChange={(e) => setDeleteConfirmationText(e.target.value)}
                placeholder="Type DELETE to confirm"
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
                  onClick={handleConfirmDeleteAccount}
                  disabled={isDeleting || deleteConfirmationText !== "DELETE"}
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

  // ═════════════════════════════════════════════════════════════════════════════
  // 2. UNAUTHENTICATED SIGN IN VIEW (Clean OTP Experience)
  // ═════════════════════════════════════════════════════════════════════════════
  return (
    <main className="min-h-screen w-full px-4 sm:px-6 lg:px-8 pt-24 pb-16 bg-transparent transition-colors duration-300 flex flex-col justify-center items-center">
      <div className="w-full max-w-md mx-auto my-auto">
        <div className="rounded-3xl border border-neutral-200/60 bg-white/65 p-8 sm:p-10 backdrop-blur-2xl transition-colors duration-300 dark:border-white/10 dark:bg-black/55 shadow-[0_30px_80px_rgba(0,0,0,0.06)] dark:shadow-[0_30px_90px_rgba(0,0,0,0.7)]">
          <div className="text-center mb-6 space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Sign In to RouteWise AI
            </h1>
            <p className="text-xs text-muted-foreground">
              Passwordless authentication via 6-digit email code
            </p>
          </div>

          {authError && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs font-medium text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {authSuccess && !authError && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
              <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
              <span>{authSuccess}</span>
            </div>
          )}

          {step === "email" ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="Enter your Gmail address"
                  autoFocus
                  required
                  className="w-full rounded-xl border border-neutral-300 bg-white/80 px-4 py-3 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:border-white/15 dark:bg-white/5 dark:focus:border-white dark:focus:ring-white transition"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-xl bg-foreground text-background py-3 text-sm font-semibold transition hover:opacity-90 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {authLoading ? "Sending Code..." : "Send Verification Code"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <input
                  ref={otpInputRef}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value.replace(/[^0-9]/g, ""));
                    if (authError) setAuthError(null);
                  }}
                  placeholder="Enter 6-digit code"
                  className="w-full rounded-xl border border-neutral-300 bg-white/80 px-4 py-3 text-center font-mono text-lg font-bold tracking-widest text-foreground placeholder:text-muted-foreground placeholder:text-sm placeholder:font-normal placeholder:tracking-normal focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:border-white/15 dark:bg-white/5 dark:focus:border-white dark:focus:ring-white transition"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-xl bg-foreground text-background py-3 text-sm font-semibold transition hover:opacity-90 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {authLoading ? "Verifying..." : "Verify & Sign In"}
              </button>

              <div className="pt-2 flex items-center justify-between text-xs text-muted-foreground">
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setAuthError(null);
                    setOtpCode("");
                  }}
                  className="inline-flex items-center gap-1 hover:text-foreground transition cursor-pointer"
                >
                  <ArrowLeft className="size-3" />
                  <span>Change Gmail</span>
                </button>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={authLoading}
                  className="hover:text-foreground transition cursor-pointer"
                >
                  Resend code
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

export default AccountPage;
