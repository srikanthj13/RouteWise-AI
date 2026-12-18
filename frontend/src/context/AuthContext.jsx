import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  avatarPayloadToObjectUrl,
  deleteActiveProfileApi,
  deleteSavedTripApi,
  getActiveProfileApi,
  getProfileAvatarApi,
  getSavedTripsApi,
  lockActiveProfile,
  saveTripApi,
  updateActiveProfileApi,
  uploadProfileAvatarFile,
} from "../platform/backendBridge";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savedTrips, setSavedTrips] = useState([]);
  const avatarObjectUrlRef = useRef(null);

  function replaceAvatarObjectUrl(nextUrl) {
    if (avatarObjectUrlRef.current && avatarObjectUrlRef.current.startsWith("blob:")) {
      URL.revokeObjectURL(avatarObjectUrlRef.current);
    }
    avatarObjectUrlRef.current = nextUrl;
    setAvatarUrl(nextUrl);
  }

  useEffect(() => {
    let cancelled = false;

    async function loadActiveVaultState() {
      try {
        const [profile, avatarPayload, tripsRes] = await Promise.all([
          getActiveProfileApi(),
          getProfileAvatarApi().catch(() => null),
          getSavedTripsApi().catch(() => ({ trips: [] })),
        ]);
        if (cancelled) return;
        setUser(profile);
        setSavedTrips(tripsRes?.trips || []);
        replaceAvatarObjectUrl(avatarPayloadToObjectUrl(avatarPayload));
      } catch (err) {
        if (!cancelled) {
          console.warn("Could not hydrate local profile vault state:", err.message);
          setUser(null);
          setSavedTrips([]);
          replaceAvatarObjectUrl(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadActiveVaultState();

    return () => {
      cancelled = true;
      replaceAvatarObjectUrl(null);
    };
  }, []);

  const refreshProfile = async () => {
    setLoading(true);
    try {
      const [profile, avatarPayload, tripsRes] = await Promise.all([
        getActiveProfileApi(),
        getProfileAvatarApi().catch(() => null),
        getSavedTripsApi().catch(() => ({ trips: [] })),
      ]);
      setUser(profile);
      setSavedTrips(tripsRes?.trips || []);
      replaceAvatarObjectUrl(avatarPayloadToObjectUrl(avatarPayload));
    } catch (err) {
      console.warn("Could not hydrate local profile vault state:", err.message);
      setUser(null);
      setSavedTrips([]);
      replaceAvatarObjectUrl(null);
    } finally {
      setLoading(false);
    }
  };

  async function updateProfile(profileData) {
    const updated = await updateActiveProfileApi(profileData);
    setUser(updated);
    return updated;
  }

  async function uploadProfilePhoto(file) {
    const payload = await uploadProfileAvatarFile(file);
    const objectUrl = avatarPayloadToObjectUrl(payload);
    replaceAvatarObjectUrl(objectUrl);
    setUser((prev) => (prev ? { ...prev, avatar_id: payload.avatar_id } : prev));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("routewise:avatar-updated", { detail: payload }));
    }
    return objectUrl;
  }

  async function deleteProfile(confirmationText) {
    const status = await deleteActiveProfileApi(confirmationText);
    replaceAvatarObjectUrl(null);
    setSavedTrips([]);
    setUser(null);
    return status;
  }

  async function lockProfile() {
    replaceAvatarObjectUrl(null);
    return lockActiveProfile();
  }

  async function fetchSavedTrips() {
    try {
      const res = await getSavedTripsApi();
      const list = res?.trips || [];
      setSavedTrips(list);
      return list;
    } catch (err) {
      console.warn("Failed to fetch saved trips:", err);
      return [];
    }
  }

  async function saveTrip(tripData) {
    const res = await saveTripApi(tripData);
    if (res?.trip) {
      setSavedTrips((prev) => {
        const filtered = prev.filter((t) => t.id !== res.trip.id);
        return [res.trip, ...filtered];
      });
      return res.trip;
    }
    return null;
  }

  async function deleteSavedTrip(tripId) {
    await deleteSavedTripApi(tripId);
    setSavedTrips((prev) => prev.filter((t) => t.id !== tripId));
  }

  const value = {
    user,
    avatarUrl,
    loading,
    savedTrips,
    refreshProfile,
    fetchSavedTrips,
    saveTrip,
    deleteSavedTrip,
    updateProfile,
    uploadProfilePhoto,
    deleteProfile,
    lockProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
