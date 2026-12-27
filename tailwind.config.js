/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F8F4EE',
        paper: '#FFFFFF',
        terracotta: {
          DEFAULT: '#C16C49',
          dark: '#A55636',
          light: '#D98E6E',
          soft: '#F2E3D9',
        },
        sand: '#E6C7AF',
        muted: '#EDE4D9',
        border: '#E2D6C8',
        ink: {
          DEFAULT: '#39332F',
          soft: '#6B6058',
          faint: '#9A8E84',
        },
        sage: '#7F8C76',
      },
      fontFamily: {
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        editorial: '0 14px 40px -16px rgba(57, 51, 47, 0.10)',
        card: '0 6px 24px -10px rgba(57, 51, 47, 0.08)',
        lift: '0 22px 48px -18px rgba(57, 51, 47, 0.15)',
        envelope: '0 24px 60px -20px rgba(57, 51, 47, 0.18)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};
