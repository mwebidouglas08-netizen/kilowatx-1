import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        "solar-flare-start": "#FFC837",
        "solar-flare-end": "#FF8008",
        "deep-night": "#1A2B48",
        graphite: "#333333",
        "cloud-white": "#F7F9FA",
        /* TakaTakaZero-inspired warm humanitarian palette */
        olive: "#6b8253",
        "olive-deep": "#3d4b2e",
        "olive-dark": "#677d50",
        "olive-soft": "#a2b591",
        ink: "#1b1b1b",
        sysilence: "#525252",
        warmpaper: "#f6f6f6",
      },
      fontFamily: {
        sans: ["Lato", "Arial", "sans-serif"],
        heading: ["Cabin", "Lato", "Arial", "sans-serif"],
      },
      borderRadius: {
        "4xl": "2rem",
      },
      boxShadow: {
        tinted: "0 10px 15px -3px rgba(255,200,55,0.2)",
        soft: "0 1px 3px rgba(0,0,0,0.05)",
      },
      animation: {
        float: "float 6s ease-in-out infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
