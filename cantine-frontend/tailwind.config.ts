import type { Config } from "tailwindcss";

const configuration: Config = {
  content: ["./src/pages/**/*.{ts,tsx}", "./src/composants/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        encre: "#18332d",
        feuille: "#2f7d5a",
        creme: "#f7f5ef",
        corail: "#d96b4a"
      }
    }
  },
  plugins: []
};

export default configuration;
