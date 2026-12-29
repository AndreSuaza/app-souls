import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        label: ["var(--font-label)", "ui-monospace", "monospace"],
      },
      backgroundImage: {
        "six-pulse":
          "linear-gradient(118deg, #7422ff 8%, #b41fd0 55%, #ff2e88 100%)",
      },
      boxShadow: {
        "six-soft": "0 8px 24px rgb(26 7 48 / 0.07)",
        "six-pop": "0 14px 30px rgb(26 7 48 / 0.22)",
        "six-btn": "0 4px 0 #0e0518",
      },
      keyframes: {
        "six-rise": {
          from: { transform: "translateY(105%)" },
          to: { transform: "none" },
        },
        "six-shuffle": {
          "0%, 100%": { transform: "none" },
          "20%": { transform: "translateX(-9%) rotate(-6deg)" },
          "40%": { transform: "translateX(9%) rotate(6deg)" },
          "60%": { transform: "translateX(-6%) rotate(-4deg)" },
          "80%": { transform: "translateX(6%) rotate(4deg)" },
        },
        "six-hit": {
          "0%, 100%": { transform: "none" },
          "25%": { transform: "translateY(var(--six-hit, -14%)) scale(1.06)" },
          "50%": { transform: "translateX(-4%) rotate(-3deg)" },
          "75%": { transform: "translateX(4%) rotate(3deg)" },
        },
        "six-up": {
          from: { opacity: "0", transform: "translateY(22px)" },
          to: { opacity: "1", transform: "none" },
        },
        "six-drop": {
          from: { opacity: "0", transform: "translateY(-8px)" },
          to: { opacity: "1", transform: "none" },
        },
        "six-pop": {
          "0%": { opacity: "0", transform: "scale(.4) rotate(-14deg)" },
          "70%": { transform: "scale(1.08) rotate(1deg)" },
          "100%": { opacity: "1", transform: "rotate(-2deg)" },
        },
        "six-wipe": {
          from: { clipPath: "inset(0 100% 0 0)" },
          to: { clipPath: "inset(0)" },
        },
        "six-panel": {
          from: { transform: "translateX(104%)" },
          to: { transform: "none" },
        },
        "admin-grow": {
          from: { transform: "scaleX(0)" },
          to: { transform: "none" },
        },
        "six-veil": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "six-kenburns": {
          from: { transform: "scale(1.02)" },
          to: { transform: "scale(1.12) translate(-1.5%, 1%)" },
        },
        "six-blob": {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "33%": { transform: "translate(9%, -12%) scale(1.15)" },
          "66%": { transform: "translate(-7%, 8%) scale(.92)" },
        },
      },
      animation: {
        "six-rise": "six-rise .9s cubic-bezier(.2,.9,.2,1) both",
        "six-up": "six-up .5s cubic-bezier(.2,.9,.2,1) both",
        "six-shuffle": "six-shuffle .8s ease-in-out .45s both",
        "six-hit": "six-hit .6s ease-out both",
        "six-drop": "six-drop .2s ease-out both",
        "six-pop": "six-pop .6s cubic-bezier(.3,1.4,.5,1) both",
        "six-wipe": "six-wipe .7s cubic-bezier(.2,.9,.2,1) both",
        "six-panel": "six-panel .5s cubic-bezier(.2,.9,.2,1) both",
        "admin-grow": "admin-grow .8s cubic-bezier(.2,.9,.2,1) both",
        "six-veil": "six-veil .25s ease-out both",
        "six-turn": "spin 90s linear infinite",
        "six-kenburns": "six-kenburns 26s ease-in-out infinite alternate",
        "six-blob": "six-blob 22s ease-in-out infinite",
      },
      colors: {
        // Paleta del rework. paper, surface, ink y mut cambian con el tema.
        six: {
          paper: "rgb(var(--six-paper) / <alpha-value>)",
          surface: "rgb(var(--six-surface) / <alpha-value>)",
          ink: "rgb(var(--six-ink) / <alpha-value>)",
          mut: "rgb(var(--six-mut) / <alpha-value>)",
          night: "#1a0730",
          vio: "#7422ff",
          mag: "#b41fd0",
          pink: "#ff2e88",
          yel: "#ffd23c",
          grn: "#19c58a",
        },
        background: "var(--background)",
        foreground: "var(--foreground)",
        tournament: {
          dark: {
            bg: "rgb(var(--tournament-dark-bg) / <alpha-value>)",
            surface: "rgb(var(--tournament-dark-surface) / <alpha-value>)",
            hero: "rgb(var(--tournament-dark-hero) / <alpha-value>)",
            border: "rgb(var(--tournament-dark-border) / <alpha-value>)",
            accent: "rgb(var(--tournament-dark-accent) / <alpha-value>)",
            header: "rgb(var(--tournament-dark-header) / <alpha-value>)",
            muted: "rgb(var(--tournament-dark-muted) / <alpha-value>)",
            "muted-strong":
              "rgb(var(--tournament-dark-muted-strong) / <alpha-value>)",
            "muted-hover":
              "rgb(var(--tournament-dark-muted-hover) / <alpha-value>)",
          },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
