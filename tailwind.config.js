export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        skyTop: 'var(--sky-top)',
        skyMid: 'var(--sky-mid)',
        skyLower: 'var(--sky-lower)',
        skyMist: 'var(--sky-mist)',
        skyHorizon: 'var(--sky-horizon)',
        skyDarkTop: 'var(--sky-dark-top)',
        skyDarkBottom: 'var(--sky-dark-bottom)',
        snow: 'rgb(var(--snow-rgb) / <alpha-value>)',
        snowShadow: 'var(--snow-shadow)',
        moon: 'var(--moon)',
        navy: 'rgb(var(--navy-rgb) / <alpha-value>)',
        teal: {
          DEFAULT: 'rgb(var(--teal-rgb) / <alpha-value>)',
          hover: 'var(--teal-hover)',
        },
        warmFrom: 'var(--warm-from)',
        warmTo: 'var(--warm-to)',
        gold: 'rgb(var(--gold-rgb) / <alpha-value>)',
        windowGlow: 'var(--window-glow)',
        christmasRed: 'var(--christmas-red)',
        pine: 'var(--pine)',
        textPrimary: 'var(--text)',
        textSoft: 'var(--text-soft)',
        /* Legacy aliases kept so hidden unused sections still compile cleanly */
        night: 'var(--navy)',
        noel: 'var(--christmas-red)',
        emerald: { DEFAULT: 'var(--teal)' },
      },
      fontFamily: {
        eyebrow: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        calc: ['"Space Grotesk"', '"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        display: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        body: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        hand: ['"Dancing Script"', 'cursive'],
        script: ['"Great Vibes"', '"Dancing Script"', 'cursive'],
      },
      borderRadius: {
        glass: 'var(--radius-card)',
        pill: 'var(--radius-pill)',
      },
      boxShadow: {
        glass: 'var(--shadow)',
        teal: 'var(--shadow-teal)',
        warm: 'var(--shadow-warm)',
      },
      backdropBlur: {
        glass: 'var(--blur-glass)',
      },
    },
  },
  plugins: [],
}
