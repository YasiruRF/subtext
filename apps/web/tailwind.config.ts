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
        lab: {
          DEFAULT: "#0B0C0E",
          raised: "#121418",
          sunk: "#08090B"
        },
        fg: {
          DEFAULT: "#ECEAE4",
          muted: "#979DA6",
          faint: "#6E747E"
        },
        signal: {
          DEFAULT: "#F0503C",
          hover: "#FF6450"
        },
        line: {
          DEFAULT: "rgb(236 234 228 / 0.09)",
          strong: "rgb(236 234 228 / 0.18)"
        }
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"]
      },
      borderRadius: {
        // Shape rule: surfaces 14px, inputs 10px, buttons/chips full pill.
        surface: "14px",
        field: "10px"
      }
    }
  },
  plugins: []
};

export default config;
