"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { KineticTextLoader } from "@/components/ui/kinetic-text-loader";
import { useTheme } from "@/context/ThemeContext";

// Sensible duration configuration
const MIN_DISPLAY_TIME = 3.0; // Seconds minimum for kinetic text animation
const MAX_SAFETY_TIMEOUT = 6.0; // Seconds maximum safety timeout so it never gets stuck
const FADE_OUT_DURATION = 0.7; // Seconds for smooth opacity fade-out

// Zero binary asset dependencies required on startup
const ABOUT_PAGE_IMAGES = [];

function preloadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = src;
    if (img.complete) {
      resolve({ src, status: "cached" });
      return;
    }
    img.onload = () => resolve({ src, status: "loaded" });
    img.onerror = () => resolve({ src, status: "error" });
  });
}

// Module-level guard to prevent replaying on route navigation or component re-renders
let hasCompletedStartup = false;

export function StartupLoadingScreen({ onFinished }) {
  const [isVisible, setIsVisible] = useState(() => !hasCompletedStartup);
  const shouldReduceMotion = useReducedMotion();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  useEffect(() => {
    if (!isVisible) return;

    let isMounted = true;

    // Minimum display timer so kinetic animation plays smoothly
    const minTimerPromise = new Promise((resolve) => {
      setTimeout(resolve, MIN_DISPLAY_TIME * 1000);
    });

    // Preload all About Us images (resolving on load or error gracefully)
    const preloadPromise = Promise.all(ABOUT_PAGE_IMAGES.map(preloadImage));

    // Hard fallback timer so screen never hangs indefinitely under bad network conditions
    const safetyPromise = new Promise((resolve) => {
      setTimeout(resolve, MAX_SAFETY_TIMEOUT * 1000);
    });

    // Complete when either: (min timer + image preloads finish) OR safety timeout triggers
    const dismissPromise = Promise.race([
      Promise.all([minTimerPromise, preloadPromise]),
      safetyPromise,
    ]);

    dismissPromise.then(() => {
      if (!isMounted) return;
      setIsVisible(false);
      hasCompletedStartup = true;
      if (onFinished) {
        onFinished();
      }
    });

    return () => {
      isMounted = false;
    };
  }, [isVisible, onFinished]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="amoled-startup-screen"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: shouldReduceMotion ? 0.2 : FADE_OUT_DURATION,
            ease: [0.4, 0, 0.2, 1],
          }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center select-none"
          style={{ backgroundColor: isDark ? "#000000" : "#ffffff" }}
          aria-live="polite"
          aria-busy="true"
        >
          {/* Centered KineticTextLoader */}
          <div className="flex items-center justify-center px-4">
            <KineticTextLoader />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default StartupLoadingScreen;
