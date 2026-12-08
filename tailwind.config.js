/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        sier: {
          dark: '#0F1A24',
          // Panel abu terang untuk latar kartu. Sebelumnya #1E2B38 (gelap) sehingga
          // teks sier-dark di atasnya tidak terbaca.
          card: '#F1F3F5',
          cardDark: '#1E2B38',
          border: '#E3E6EA',
          teal: '#0B6E78',
          tealLight: '#63E6BE',
          amber: '#F59F00',
          orange: '#E8590C',
          red: '#C92A2A',
          green: '#2F9E44',
          gray: '#868E96',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
}