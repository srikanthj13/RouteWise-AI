import { Route, Routes } from "react-router-dom";

import Footer from "./components/layout/Footer";
import Navbar from "./components/layout/Navbar";
import StartupLoadingScreen from "./components/common/StartupLoadingScreen";
import ScrollToTop from "./components/common/ScrollToTop";
import { WaveGridBackground } from "./components/ui/wave-grid-background";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider, useTheme } from "./context/ThemeContext";

import HomePage from "./pages/HomePage";
import BookingPage from "./pages/BookingPage";
import SavedTripsPage from "./pages/SavedTripsPage";
import AboutPage from "./pages/AboutPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import TeamPage from "./pages/TeamPage";
import AccountPage from "./pages/AccountPage";
import LoginPage from "./pages/LoginPage";
import ResultsPage from "./pages/ResultsPage";

function AppContent() {
  const { theme } = useTheme();

  // WaveGrid colors: subtle dark grey in dark mode; white + blue in light mode
  const isDark = theme === "dark";
  const colorBase = isDark ? "#252525" : "#ffffff";
  const colorHigh = isDark ? "#FFFFFF" : "#0055ff";

  return (
    <div
      className="relative min-h-screen flex flex-col justify-between transition-colors duration-300 overflow-x-clip"
      style={{ backgroundColor: colorBase, color: "var(--fg)" }}
    >
      {/* ── Global Route Navigation Scroll Reset ──────────────────────────── */}
      <ScrollToTop />

      {/* ── Fixed Full-Page Interactive Wave Grid Background ──────────────── */}
      {/*
        Extends behind the floating Spotlight Navbar, hero, and all page content.
        Three.js shaders, lighting, mouse tracking, and auto ripples are preserved.
      */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <WaveGridBackground
          colorBase={colorBase}
          colorHigh={colorHigh}
          isDark={isDark}
          className="w-full h-full"
        />
      </div>

      {/* ── Floating Independent Spotlight Navbar + Theme Toggle ─────────── */}
      <Navbar />

      {/* ── Main Content Routes ───────────────────────────────────────────── */}
      <div className="relative z-10 flex-1 flex flex-col">
        <Routes>
          {/* Core Multi-Page Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/booking" element={<BookingPage />} />
          <Route path="/saved-trips" element={<SavedTripsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/team" element={<AboutPage />} />
          <Route path="/account" element={<AccountPage />} />

          {/* Preserved Functionality Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/results" element={<ResultsPage />} />
          {/* Catch-all redirect to Home */}
          <Route path="*" element={<HomePage />} />
        </Routes>
      </div>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <StartupLoadingScreen />
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
