import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bauer: {
          stone: "#F4F2EE",
          paper: "#FAF9F6",
          border: "#E5E1D8",
          forest: "#0E1A12",
          forestMid: "#16291D",
          forestLight: "#1F3A29",
          brass: "#C8A253",
          brassLight: "#DFC07A",
          brassDark: "#9E7B34",
          ink: "#141916",
        },
        petrol: {
          50: "#f0f7f9",
          100: "#daecf1",
          200: "#b9dbe5",
          300: "#89c1d3",
          400: "#529eb9",
          500: "#36829e",
          600: "#2d6a85",
          700: "#28576d",
          800: "#26495b",
          900: "#233e4e",
          950: "#122733",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Plus Jakarta Sans", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "ui-monospace", "monospace"],
      },
      boxShadow: {
        architectural: "0 1px 2px rgba(14, 26, 18, 0.04), 0 8px 24px -6px rgba(14, 26, 18, 0.06)",
        "architectural-lg": "0 4px 12px rgba(14, 26, 18, 0.06), 0 20px 44px -12px rgba(14, 26, 18, 0.12)",
      },
    },
  },
  plugins: [],
};
export default config;
