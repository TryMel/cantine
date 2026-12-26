import type { Config } from "tailwindcss";

const configuration: Config = {
  content: [
    "./src/pages/**/*.{ts,tsx}",
    "./src/composants/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        encre: "#18181B",
        creme: "#FAFAFA",
        sable: "#F4F4F5",
        bord: "#E4E4E7",
        safran: "#C84B20",
        feuille: "#C84B20",
        basilic: "#1F7A4C",
        corail: "#BE2B3C",
        mangue: "#D97706"
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"]
      },
      keyframes: {
        apparait: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        apparait: "apparait 0.22s ease-out both"
      }
    }
  },
  plugins: []
};

export default configuration;
