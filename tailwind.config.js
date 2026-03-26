/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      // ── ui-ux-pro-max: Fintech OLED palette ──────────────────────────────
      colors: {
        fintech: {
          bg:        "#020617",
          surface:   "#0F172A",
          surface2:  "#1E293B",
          surface3:  "#334155",
          gain:      "#22C55E",
          loss:      "#EF4444",
          warn:      "#F59E0B",
          accent:    "#F97316",
          pink:      "#EC4899",
          text:      "#F8FAFC",
          muted:     "#94A3B8",
          subtle:    "#475569",
        },
      },
      fontFamily: {
        // Inter — "Minimal Swiss" pairing for dashboards (ui-ux-pro-max typography)
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      transitionTimingFunction: {
        "expo-out": "cubic-bezier(0.16, 1, 0.3, 1)",
        smooth:     "cubic-bezier(0.4, 0, 0.2, 1)",
      },
      animation: {
        "fade-in":   "fadeIn 200ms cubic-bezier(0.16, 1, 0.3, 1)",
        "slide-up":  "slideUp 300ms cubic-bezier(0.16, 1, 0.3, 1)",
        "scale-in":  "scaleIn 200ms cubic-bezier(0.16, 1, 0.3, 1)",
        "pulse-glow":"pulseGlow 2s ease-in-out infinite",
        "num-tick":  "numTick 250ms cubic-bezier(0.16, 1, 0.3, 1)",
      },
      keyframes: {
        fadeIn:   { from: { opacity: "0" }, to: { opacity: "1" } },
        slideUp:  { from: { opacity: "0", transform: "translateY(12px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        scaleIn:  { from: { opacity: "0", transform: "scale(0.95)" }, to: { opacity: "1", transform: "scale(1)" } },
        pulseGlow:{
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(249,115,22,0)" },
          "50%":       { boxShadow: "0 0 20px 4px rgba(249,115,22,0.15)" },
        },
        numTick: {
          "0%":   { opacity: "0.4", transform: "translateY(4px) scale(0.96)" },
          "100%": { opacity: "1",   transform: "translateY(0) scale(1)" },
        },
      },
      boxShadow: {
        "card":      "0 1px 0 rgba(255,255,255,0.04), 0 4px 24px rgba(0,0,0,0.4)",
        "raised":    "0 1px 0 rgba(255,255,255,0.06), 0 8px 32px rgba(0,0,0,0.6)",
        "glow-accent":"0 0 20px rgba(249,115,22,0.25)",
        "glow-gain": "0 0 16px rgba(34,197,94,0.2)",
      },
    },
  },
  plugins: [],
};
