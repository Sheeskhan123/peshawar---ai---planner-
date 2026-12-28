import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        emeraldDeep: '#022C22',
        emeraldRich: '#064E3B',
        emeraldBrand: '#059669',
        emeraldBright: '#10B981',
        emeraldGlow: '#34D399',
        warmWhite: '#FAF8F3',
        warmCream: '#F4F1EA',
        obsidian: '#090D0B',
        obsidianCard: '#111915',
      },
      borderRadius: {
        editorial: '20px',
      },
      boxShadow: {
        pill: '0 10px 30px -10px rgba(2, 44, 34, 0.16), 0 1px 0 rgba(255, 255, 255, 0.65) inset',
        card: '0 24px 54px -18px rgba(2, 44, 34, 0.16)',
        cardDark: '0 24px 54px -18px rgba(0, 0, 0, 0.65)',
      },
    },
  },
  plugins: [],
};

export default config;
