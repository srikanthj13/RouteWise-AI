import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * ScrollToTop - Global Route Navigation Scroll Reset
 * Automatically resets viewport and document scroll position to the very top (0, 0)
 * whenever the user navigates to a different route/pathname.
 *
 * - Does not interfere with in-page scrolling.
 * - Does not trigger during ordinary component re-renders or state changes.
 * - Preserves internal dashboard container behavior while ensuring page switches start at top.
 */
export function ScrollToTop() {
  const { pathname } = useLocation();

  // Set scroll restoration to manual to prevent browser from restoring stale scroll offsets
  useEffect(() => {
    if (typeof window !== "undefined" && "scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  // Trigger scroll-to-top whenever the route/pathname changes
  useEffect(() => {
    // 1. Reset window viewport scroll position instantly
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });

    // 2. Reset documentElement and document.body scroll positions
    if (typeof document !== "undefined") {
      if (document.documentElement) {
        document.documentElement.scrollTop = 0;
        document.documentElement.scrollLeft = 0;
      }
      if (document.body) {
        document.body.scrollTop = 0;
        document.body.scrollLeft = 0;
      }

      // 3. Reset internal dashboard scroll container if present when navigating
      const dashboardContainer = document.getElementById("dashboard-scroll-container");
      if (dashboardContainer) {
        dashboardContainer.scrollTop = 0;
        dashboardContainer.scrollLeft = 0;
      }
    }
  }, [pathname]);

  return null;
}

export default ScrollToTop;
