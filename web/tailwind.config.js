/** @type {import('tailwindcss').Config} */
// Every color resolves through a CSS variable (see src/styles/tokens.css),
// so the High Contrast theme restyles the entire app, not just a few classes.
const v = (name) => `rgb(var(--aw-${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: v('navy'),
          'navy-dark': v('navy-dark'),
          'navy-light': v('navy-light'),
          teal: v('teal'),
          'teal-dark': v('teal-dark'),
          'teal-soft': v('teal-soft'),
          bg: v('bg'),
          surface: v('surface'),
          ink: v('ink'),
          muted: v('muted'),
          border: v('border'),
          field: v('field'),
          onnavy: v('on-navy'),
          onteal: v('on-teal'),
          side: v('side'),
          'side-ink': v('side-ink'),
          'side-muted': v('side-muted'),
        },
        status: {
          ok: v('ok'),
          'ok-bg': v('ok-bg'),
          caution: v('caution'),
          'caution-bg': v('caution-bg'),
          blocked: v('blocked'),
          'blocked-bg': v('blocked-bg'),
          onblocked: v('on-blocked'),
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(18, 59, 103, 0.06), 0 6px 18px -8px rgba(18, 59, 103, 0.14)',
        elevated: '0 16px 40px -12px rgba(18, 59, 103, 0.28)',
      },
      borderRadius: {
        xl: '14px',
        '2xl': '20px',
      },
    },
  },
  plugins: [],
};
