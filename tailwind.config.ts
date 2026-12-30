import type { Config } from "tailwindcss";

const solid = (name: string) => ({ DEFAULT: `rgb(var(--color-${name}-solid) / <alpha-value>)` });
const solids = { info: solid("info"), success: solid("success"), warning: solid("warning"), destructive: solid("destructive") };

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--color-canvas) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        surfaceMuted: "rgb(var(--color-surface-muted) / <alpha-value>)",
        line: { DEFAULT: "rgb(var(--color-line) / <alpha-value>)", strong: "rgb(var(--color-line-strong) / <alpha-value>)" },
        shade: "rgb(var(--color-shadow) / <alpha-value>)", // behind an open sheet
        // Text and icons on a solid fill, such as text-onBrand on bg-brand.
        onBrand: "rgb(var(--color-brand-foreground) / <alpha-value>)",
        onSuccess: "rgb(var(--color-success-foreground) / <alpha-value>)",
        onDestructive: "rgb(var(--color-destructive-foreground) / <alpha-value>)",
        button2: "rgb(var(--color-button-2) / <alpha-value>)",
        onButton2: "rgb(var(--color-button-2-foreground) / <alpha-value>)",
        text: {
          DEFAULT: "rgb(var(--color-text) / <alpha-value>)",
          muted: "rgb(var(--color-text-muted) / <alpha-value>)",
          subtle: "rgb(var(--color-text-subtle) / <alpha-value>)",
        },
        label: "rgb(var(--color-text-muted) / <alpha-value>)",
        muted: "rgb(var(--color-text-subtle) / <alpha-value>)",
        subtle: "rgb(var(--color-line) / <alpha-value>)",
        brand: {
          DEFAULT: "rgb(var(--color-brand) / <alpha-value>)",
          strong: "rgb(var(--color-brand-strong) / <alpha-value>)",
          soft: "rgb(var(--color-brand-soft) / <alpha-value>)",
          wash: "rgb(var(--color-brand-wash) / <alpha-value>)",
        },
        destructive: {
          DEFAULT: "rgb(var(--color-destructive) / <alpha-value>)",
          strong: "rgb(var(--color-destructive-strong) / <alpha-value>)",
          soft: "rgb(var(--color-destructive-soft) / <alpha-value>)",
          line: "rgb(var(--color-destructive-line) / <alpha-value>)",
        },
        warning: {
          DEFAULT: "rgb(var(--color-warning) / <alpha-value>)",
          strong: "rgb(var(--color-warning-strong) / <alpha-value>)",
          soft: "rgb(var(--color-warning-soft) / <alpha-value>)",
          line: "rgb(var(--color-warning-line) / <alpha-value>)",
        },
        urgent: {
          DEFAULT: "rgb(var(--color-urgent) / <alpha-value>)",
          soft: "rgb(var(--color-urgent-soft) / <alpha-value>)",
        },
        success: {
          DEFAULT: "rgb(var(--color-success) / <alpha-value>)",
          soft: "rgb(var(--color-success-soft) / <alpha-value>)",
        },
        // The theme's own highlights, for telling things apart.
        secondary: {
          DEFAULT: "rgb(var(--color-secondary) / <alpha-value>)",
          soft: "rgb(var(--color-secondary-soft) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(var(--color-tertiary) / <alpha-value>)",
          soft: "rgb(var(--color-tertiary-soft) / <alpha-value>)",
        },
        // Things you know, such as times. Things you do, such as buttons and links, are brand.
        info: { DEFAULT: "rgb(var(--color-info) / <alpha-value>)", soft: "rgb(var(--color-info-soft) / <alpha-value>)" },
        progress: "rgb(var(--color-progress-solid) / <alpha-value>)", // the filled part of a progress bar
        onProgress: "rgb(var(--color-progress-foreground) / <alpha-value>)",
        "progress-ring": "rgb(var(--color-progress-ring) / <alpha-value>)",
        track: "rgb(var(--color-progress-track) / <alpha-value>)", // the empty part of a progress bar
        planned: "rgb(var(--color-planned) / <alpha-value>)",
        penalty: "rgb(var(--color-penalty) / <alpha-value>)",
      },
      // Ticks and bars use the theme's own color as it is. Words in that color (text-success) may be darker or lighter, to be readable.
      backgroundColor: solids,
      borderColor: solids,
      boxShadow: {
        panel: "0 24px 60px rgba(73, 104, 161, 0.12)",
        soft: "0 10px 30px rgba(26, 42, 78, 0.08)",
      },
      borderRadius: {
        // A theme can make them rounder or squarer: `corners` in src/themes/menu.ts.
        md: "var(--radius-md, 0.375rem)",
        lg: "var(--radius-lg, 0.5rem)",
        xl: "var(--radius-xl, 1rem)",
        '2xl': "var(--radius-2xl, 1.5rem)",
        '3xl': "var(--radius-3xl, 2rem)",
      },
      fontFamily: {
        sans: ["ui-sans-serif", "system-ui", "sans-serif"],
      },
      fontSize: {
        caption: ["10px", { lineHeight: "1.2" }],
        "type-label": ["11px", { lineHeight: "1.25" }],
        body: ["13px", { lineHeight: "1.4" }],
        "body-md": ["14px", { lineHeight: "1.45" }],
      },
    },
  },
  plugins: [],
};

export default config;
