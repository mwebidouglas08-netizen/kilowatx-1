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
