/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
    "./Dashboard/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Manrope", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"]
      },
      spacing: {
        "4.5": "1.125rem",
        "6.5": "1.625rem",
        "17": "4.25rem",
        "18": "4.5rem"
      },
      colors: {
        ink: "#09111f",
        glow: "#6ee7b7",
        coral: "#fb7185",
        mist: "#dbeafe",
        sidebar: {
          DEFAULT: "var(--sidebar)",
          foreground: "var(--sidebar-foreground)",
          border: "var(--sidebar-border)",
          primary: "var(--sidebar-primary)",
          "primary-foreground": "var(--sidebar-primary-foreground)",
          accent: "var(--sidebar-accent)",
          "accent-foreground": "var(--sidebar-accent-foreground)"
        },
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)"
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)"
        },
        muted: {
          DEFAULT: "var(--muted-bg)",
          foreground: "var(--muted)"
        },
        card: {
          DEFAULT: "var(--card-bg)",
          foreground: "var(--fg)"
        },
        background: "var(--bg)",
        foreground: "var(--fg)",
        ring: "var(--ring)"
      },
      boxShadow: {
        panel: "0 20px 60px rgba(15, 23, 42, 0.25)"
      },
      backgroundImage: {
        "hero-grid":
          "radial-gradient(circle at top left, rgba(110,231,183,0.14), transparent 32%), radial-gradient(circle at 80% 0%, rgba(251,113,133,0.16), transparent 28%), linear-gradient(180deg, #08111f 0%, #111b2d 52%, #edf3ff 52%, #f8fafc 100%)"
      }
    }
  },
  plugins: []
};
