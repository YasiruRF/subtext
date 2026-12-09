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
        paper: {
          DEFAULT: "#F2EFE9",
          deep: "#E6E1D6"
        },
        carbon: {
          DEFAULT: "#0E0D0B",
          soft: "#171613"
        },
        ink: {
          DEFAULT: "#121211",
          muted: "#746F66"
        },
        vermilion: {
          DEFAULT: "#FF3B1D",
          deep: "#D92B10"
        }
      },
      fontFamily: {
        serif: ["var(--font-instrument-serif)", "Georgia", "serif"],
        display: ["var(--font-syne)", "system-ui", "sans-serif"],
        mono: ["var(--font-plex-mono)", "ui-monospace", "monospace"]
      }
    }
  },
  plugins: []
};

export default config;
