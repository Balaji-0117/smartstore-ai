/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        peach: "#FFB991",
        espresso: "#321505",
        coral: "#F45B35",
        cream: "#F8E4D2",
        surface: "#FFF8F2",
        muted: "#8A7468",
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Manrope"', "system-ui", "sans-serif"],
        display: ['"Plus Jakarta Sans"', '"Manrope"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 10px 30px -12px rgba(50, 21, 5, 0.12)",
        card: "0 4px 20px -6px rgba(50, 21, 5, 0.08)",
        lift: "0 16px 36px -14px rgba(50, 21, 5, 0.18)",
      },
    },
  },
  plugins: [],
};
