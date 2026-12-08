/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#0F3D2A', 700: '#17513A', 100: '#DCE7E0', 50: '#EEF3EF' },
        gold: { DEFAULT: '#B8862B', dark: '#8A6416', light: '#E9D8AE' },
        cream: '#FAF7F2',
        sand: '#F0E9DC',
        bark: '#3B2A1E',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
