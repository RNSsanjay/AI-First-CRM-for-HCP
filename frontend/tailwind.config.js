/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        primary: '#0ea5e9', // Professional Blue (Sky 500)
        primaryHover: '#0284c7', // Sky 600
        secondary: '#f8fafc', // Slate 50
        accentTeal: '#0f766e', // Teal 700
      }
    },
  },
  plugins: [],
}
