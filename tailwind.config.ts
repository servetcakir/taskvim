import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#f7f8fa",
        surface: "#ffffff",
        ink: "#202631",
        muted: "#697386",
        line: "#e1e5eb",
        accent: "#4969ce",
        "accent-hover": "#3d59b5",
        success: "#278361",
        warning: "#9a631b",
        danger: "#b94a4a",
      },
      boxShadow: {
        panel: "0 12px 36px -18px rgba(32,38,49,.18)",
      },
    },
  },
  plugins: [],
} satisfies Config;
