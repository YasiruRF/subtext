import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        // Night broadcast palette: deep weather-map navy + one storm orange.
        lab: {
          DEFAULT: "#0A0E17",
          raised: "#111726",
          sunk: "#070A11"
        },
        fg: {
          DEFAULT: "#E8EDF3",
          muted: "#97A3B6",
          faint: "#68758C"
        },
        signal: {
          DEFAULT: "#FF5B2E",
          hover: "#FF7449"
        },
        line: {
          DEFAULT: "rgb(232 237 243 / 0.1)",
          strong: "rgb(232 237 243 / 0.2)"
        }
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
        display: ["var(--font-display)", "var(--font-geist-sans)", "sans-serif"]
      },
      borderRadius: {
        // Shape rule: surfaces 14px, inputs 10px, buttons/chips/keys full pill.
        surface: "14px",
        field: "10px"
      }
    }
  },
  plugins: []
};

export default config;
