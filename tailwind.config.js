/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        forest: "#17372d",
        leaf: "#d8c39a",
        clay: "#a77b4e",
        sand: "#f6f3ec",
        olive: "#5d7355"
      },
      boxShadow: {
        soft: "0 18px 45px rgba(23, 55, 45, 0.12)"
      }
    }
  },
  plugins: []
};
