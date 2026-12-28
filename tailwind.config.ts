import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--canvas) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        column: "rgb(var(--column) / <alpha-value>)",
        raised: "rgb(var(--raised) / <alpha-value>)",
        subtle: "rgb(var(--subtle) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        "line-strong": "rgb(var(--line-strong) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        "accent-fill": "rgb(var(--accent-fill) / <alpha-value>)",
        "accent-hover": "rgb(var(--accent-hover) / <alpha-value>)",
        success: "rgb(var(--success) / <alpha-value>)",
        warning: "rgb(var(--warning) / <alpha-value>)",
        danger: "rgb(var(--danger) / <alpha-value>)",
        "danger-fill": "rgb(var(--danger-fill) / <alpha-value>)",
        "danger-hover": "rgb(var(--danger-hover) / <alpha-value>)",
        "danger-soft": "rgb(var(--danger-soft) / <alpha-value>)",
        "danger-line": "rgb(var(--danger-line) / <alpha-value>)",
      },
      boxShadow: {
        panel: "0 12px 36px -18px rgba(32,38,49,.18)",
      },
    },
  },
  plugins: [],
} satisfies Config;
