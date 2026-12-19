/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkBg: '#0D0D0D',
        cardBg: '#171717',
        cardBorder: '#262626',
        accentOrange: '#F97316',
        accentGreen: '#10B981',
        textMuted: '#A1A1AA',
      },
    },
  },
  plugins: [],
}
