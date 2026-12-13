import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#FAF7F2',
        surface: '#FFFFFF',
        ink: '#171614',
        muted: '#5C5852',
        accent: {
          DEFAULT: '#C84B31',
          hover: '#A83B24',
          soft: '#FBEAE6',
        },
        brass: {
          DEFAULT: '#B45309',
          soft: '#FEF3C7',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        ticket: '0 10px 30px -12px rgba(23, 22, 20, 0.12)',
      },
    },
  },
  plugins: [],
} satisfies Config;
