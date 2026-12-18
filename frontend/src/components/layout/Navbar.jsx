import { useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { SpotlightNavbar } from "../ui/spotlight-navbar";

const navigationItems = [
  { label: "Home", href: "/" },
  { label: "Booking", href: "/booking" },
  { label: "Saved Trips", href: "/saved-trips" },
  { label: "About", href: "/about" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Profile", href: "/profile" },
];

/** Sun icon for light mode */
function SunIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="12" r="5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
    </svg>
  );
}

/** Moon icon for dark mode */
function MoonIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
    </svg>
  );
}

function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const isDark = theme === "dark";

  // Derive active index based on route
  const getActiveIndex = (pathname) => {
    if (pathname === "/") return 0;
    if (pathname.startsWith("/booking") || pathname.startsWith("/results")) return 1;
    if (pathname.startsWith("/saved-trips")) return 2;
    if (pathname.startsWith("/about") || pathname.startsWith("/team")) return 3;
    if (pathname.startsWith("/privacy")) return 4;
    if (pathname.startsWith("/profile") || pathname.startsWith("/account")) return 5;
    return 0;
  };

  const activeIndex = getActiveIndex(location.pathname);

  return (
    <>
      {/* ── 1. FLOATING SPOTLIGHT NAVBAR (HORIZONTALLY CENTRED) ── */}
      <aside
        aria-label="Main Navigation"
        className="fixed top-5 sm:top-6 left-1/2 -translate-x-1/2 z-50 pointer-events-auto max-w-[calc(100vw-5rem)] sm:max-w-none"
      >
        <SpotlightNavbar
          items={navigationItems}
          defaultActiveIndex={activeIndex}
          onItemClick={(item) => navigate(item.href)}
          className="w-auto"
        />
      </aside>

      {/* ── 2. SEPARATE CIRCULAR THEME TOGGLE (VERTICALLY ALIGNED) ── */}
      <button
        type="button"
        onClick={toggleTheme}
        className="fixed top-5 sm:top-6 right-3 sm:right-6 md:right-8 z-50 flex h-11 w-11 items-center justify-center rounded-full glass-border spotlight-nav-bg spotlight-nav-shadow transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer pointer-events-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 dark:focus-visible:ring-white/30"
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        title={isDark ? "Light mode" : "Dark mode"}
      >
        {isDark ? (
          <SunIcon className="h-4 w-4 text-amber-400" />
        ) : (
          <MoonIcon className="h-4 w-4 text-neutral-600 dark:text-neutral-300" />
        )}
      </button>
    </>
  );
}

export default Navbar;
