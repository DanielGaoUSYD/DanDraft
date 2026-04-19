import type { Config } from 'tailwindcss';

export default {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eff5ff',
          100: '#dbe8ff',
          400: '#5f93dd',
          500: '#4a7fc8',
          700: '#1f3f67',
          800: '#142f4f',
          900: '#0f223d',
          950: '#09172b',
        },
        surface: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
        },
      },
      boxShadow: {
        panel: '0 24px 60px -24px rgba(9, 23, 43, 0.55)',
        card: '0 18px 45px -28px rgba(15, 34, 61, 0.3)',
      },
    },
  },
  plugins: [],
} satisfies Config;
