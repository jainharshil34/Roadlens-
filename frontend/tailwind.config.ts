import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-poppins)", "sans-serif"],
        serif: ["var(--font-source-serif)", "serif"],
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        border: "rgba(255, 255, 255, 0.08)",
        ring: "rgba(255, 255, 255, 0.2)",
      },
      animation: {
        "shimmer-sweep": "shimmer-sweep 4s linear infinite",
        "skeleton-wave": "skeleton-wave 1.6s ease-in-out infinite",
        "marquee": "marquee 28s linear infinite",
        "pulse-slow": "pulse-slow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "marker-pulse": "marker-pulse 2s cubic-bezier(0.25, 0, 0, 1) infinite",
        "scan-sweep": "scan-sweep 2.5s ease-in-out infinite",
      },
      keyframes: {
        "shimmer-sweep": {
          "0%": { "background-position": "-200% center" },
          "100%": { "background-position": "200% center" },
        },
        "skeleton-wave": {
          "0%": { "background-position": "-400px 0" },
          "100%": { "background-position": "400px 0" },
        },
        "marquee": {
          "from": { transform: "translateX(0)" },
          "to": { transform: "translateX(-50%)" },
        },
        "pulse-slow": {
          "0%, 100%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.15)", opacity: "0.5" },
        },
        "marker-pulse": {
          "0%": { r: "12px", opacity: "0.9" },
          "70%": { r: "28px", opacity: "0" },
          "100%": { r: "28px", opacity: "0" },
        },
        "scan-sweep": {
          "0%": { top: "0%", opacity: "0" },
          "10%, 90%": { opacity: "1" },
          "100%": { top: "100%", opacity: "0" },
        },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};
export default config;
