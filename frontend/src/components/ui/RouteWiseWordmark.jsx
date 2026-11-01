import { useTheme } from "../../context/ThemeContext";

/**
 * RouteWise AI Wordmark
 *
 * A large, minimal, modern typographic wordmark using Manrope 800.
 * Theme-aware: black on light, white on dark.
 * No decorative SVG paths, no icon, no subtitle.
 */
export function RouteWiseWordmark({ className = "" }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div
      className={`select-none flex flex-col items-center justify-center gap-0 ${className}`}
      aria-label="RouteWise AI"
      role="img"
    >
      {/*
        Two lines, stacked:
          Line 1: "ROUTEWISE"  — all-caps, ultra-wide, tracking-widest
          Line 2: "AI"         — right-aligned to the block, smaller, muted weight

        Both rendered in Manrope 800 for clean geometric sans-serif premium look.
      */}
      <div className="flex flex-col items-center leading-none">
        {/* Primary wordmark line */}
        <span
          style={{
            fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
            fontWeight: 800,
            fontSize: "clamp(2.8rem, 10vw, 8.5rem)",
            letterSpacing: "0.18em",
            color: isDark ? "#ffffff" : "#000000",
            lineHeight: 1,
            textTransform: "uppercase",
            // Subtle shadow only in dark mode — a faint glow to lift text off the black grid
            textShadow: isDark
              ? "0 0 60px rgba(255,255,255,0.08)"
              : "none",
          }}
        >
          RouteWise
        </span>

        {/* "AI" — smaller, right-aligned, restrained weight */}
        <span
          style={{
            fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
            fontWeight: 700,
            fontSize: "clamp(0.7rem, 2vw, 1.6rem)",
            letterSpacing: "0.55em",
            color: isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.35)",
            lineHeight: 1,
            textTransform: "uppercase",
            alignSelf: "flex-end",
            marginRight: "-0.55em", /* compensate for trailing letter-spacing */
            marginTop: "0.35em",
            textShadow: "none",
          }}
        >
          AI
        </span>
      </div>
    </div>
  );
}

export default RouteWiseWordmark;
