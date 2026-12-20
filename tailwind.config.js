export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: '#050816',
        noel: '#ff4d6d',
        gold: '#ffd166',
        emerald: { DEFAULT: '#2dd4a7' },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        body: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        hand: ['"Dancing Script"', 'cursive'],
        script: ['"Great Vibes"', '"Dancing Script"', 'cursive'],
      },
      borderRadius: {
        glass: '24px',
      },
    },
  },
  plugins: [],
}
