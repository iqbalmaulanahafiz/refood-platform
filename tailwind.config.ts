import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "#1B4332",
          dark: "#133124",
          medium: "#2D6A4F",
          leaf: "#40916C",
          mint: "#EDF6F2",
        },
        cream: "#FAF9F5",
      },
    },
  },
  plugins: [],
};
export default config;
