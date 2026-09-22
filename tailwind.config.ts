import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        navy: "rgb(var(--navy) / <alpha-value>)",
        "navy-deep": "rgb(var(--navy-deep) / <alpha-value>)",
        green: "rgb(var(--green) / <alpha-value>)",
        "green-dark": "rgb(var(--green-dark) / <alpha-value>)",
        amber: "rgb(var(--amber) / <alpha-value>)",
        red: "rgb(var(--red) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
      },
      boxShadow: {
        panel: "0 6px 16px -8px rgba(16,24,38,0.12)",
        "panel-lg": "0 16px 40px -18px rgba(16,24,38,0.16)",
      },
    },
  },
  plugins: [],
};
export default config;
