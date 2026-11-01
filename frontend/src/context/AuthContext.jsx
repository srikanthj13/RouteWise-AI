import { createContext, useContext, useEffect, useState } from "react";
import {
  deleteAccountApi,
  deleteSavedTripApi,
  getMeApi,
  getSavedTripsApi,
  logoutApi,
  resendOtpApi,
  saveTripApi,
  sendOtpApi,
  updateProfileApi,
  uploadProfilePhotoApi,
  verifyOtpApi,
} from "../api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem("routewise_user");
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("routewise_token") || null);
  const [loading, setLoading] = useState(true);
  const [savedTrips, setSavedTrips] = useState([]);

  // Validate existing session on application boot
  useEffect(() => {
    async function initSession() {
      const storedToken = localStorage.getItem("routewise_token");
      if (!storedToken) {
        setLoading(false);
        setSavedTrips([]);
        return;
      }

      try {
        const currentUser = await getMeApi();
        setUser(currentUser);
        localStorage.setItem("routewise_user", JSON.stringify(currentUser));
        // Immediately fetch saved trips belonging strictly to this authenticated user
        const tripsRes = await getSavedTripsApi();
        setSavedTrips(tripsRes.trips || []);
      } catch (err) {
        console.warn("Session expired or invalid, signing out:", err.message);
        localStorage.removeItem("routewise_token");
        localStorage.removeItem("routewise_user");
        localStorage.removeItem("routewise_guest_saved_trips");
        setUser(null);
        setToken(null);
        setSavedTrips([]);
      } finally {
        setLoading(false);
      }
    }

    initSession();
  }, []);

  async function requestOtp(email) {
    return await sendOtpApi(email);
  }

  async function resendOtp(email) {
    return await resendOtpApi(email);
  }

  async function loginWithOtp(email, otp) {
    const res = await verifyOtpApi(email, otp);
    if (res.access_token && res.user) {
      localStorage.setItem("routewise_token", res.access_token);
      localStorage.setItem("routewise_user", JSON.stringify(res.user));
      setToken(res.access_token);
      setUser(res.user);

      // Immediately fetch authenticated user's journeys from MongoDB
      try {
        const tripsRes = await getSavedTripsApi();
        setSavedTrips(tripsRes.trips || []);
      } catch (err) {
        console.warn("Could not fetch trips immediately after login:", err);
      }
    }
    return res;
  }

  async function logout() {
    try {
      if (token) {
        await logoutApi();
      }
    } catch (err) {
      console.warn("Logout API warning:", err.message);
    } finally {
      localStorage.removeItem("routewise_token");
      localStorage.removeItem("routewise_user");
      localStorage.removeItem("routewise_guest_saved_trips");
      setUser(null);
      setToken(null);
      setSavedTrips([]);
    }
  }

  async function updateProfile(profileData) {
    const updated = await updateProfileApi(profileData);
    setUser(updated);
    localStorage.setItem("routewise_user", JSON.stringify(updated));
    return updated;
  }

  async function uploadProfilePhoto(file) {
    const res = await uploadProfilePhotoApi(file);
    if (res.user) {
      setUser(res.user);
      localStorage.setItem("routewise_user", JSON.stringify(res.user));
      return res.user;
    }
    return res;
  }

  async function deleteAccount() {
    try {
      await deleteAccountApi();
    } finally {
      localStorage.removeItem("routewise_token");
      localStorage.removeItem("routewise_user");
      localStorage.removeItem("routewise_guest_saved_trips");
      setUser(null);
      setToken(null);
      setSavedTrips([]);
    }
    return { success: true };
  }

  async function fetchSavedTrips() {
    if (!token) {
      setSavedTrips([]);
      return [];
    }
    try {
      const res = await getSavedTripsApi();
      const list = res.trips || [];
      setSavedTrips(list);
      return list;
    } catch (err) {
      console.warn("Failed to fetch saved trips:", err);
      return [];
    }
  }

  async function saveTrip(tripData) {
    if (!token) {
      throw new Error("Please sign in to save journeys to your RouteWise AI account.");
    }

    try {
      const res = await saveTripApi(tripData);
      if (res.trip) {
        // Prevent duplicate entry in UI state
        setSavedTrips((prev) => {
          const filtered = prev.filter((t) => t.id !== res.trip.id);
          return [res.trip, ...filtered];
        });
        return res.trip;
      }
    } catch (err) {
      console.error("Save trip error:", err);
      throw err;
    }
  }

  async function deleteSavedTrip(tripId) {
    if (!token) return;

    try {
      await deleteSavedTripApi(tripId);
      setSavedTrips((prev) => prev.filter((t) => t.id !== tripId));
    } catch (err) {
      console.error("Delete trip error:", err);
      throw err;
    }
  }

  // Load saved trips whenever token changes
  useEffect(() => {
    if (token) {
      fetchSavedTrips();
    } else {
      setSavedTrips([]);
    }
  }, [token]);

  const value = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    loading,
    savedTrips,
    fetchSavedTrips,
    saveTrip,
    deleteSavedTrip,
    requestOtp,
    resendOtp,
    loginWithOtp,
    logout,
    updateProfile,
    uploadProfilePhoto,
    deleteAccount,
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
