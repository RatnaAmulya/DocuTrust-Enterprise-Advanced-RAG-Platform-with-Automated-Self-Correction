/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          darkBg: "#0a0b10",
          darkCard: "#11131e",
          accentBlue: "#3b82f6",
          accentPurple: "#8b5cf6",
          accentCyan: "#06b6d4",
          borderGray: "#1f2937",
        }
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
      },
      backdropBlur: {
        xs: "2px",
      }
    },
  },
  plugins: [],
}
