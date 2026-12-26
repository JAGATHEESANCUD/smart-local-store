import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'var(--font-tamil)', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['var(--font-inter)', 'var(--font-tamil)', 'system-ui', '-apple-system', 'sans-serif'],
        latin: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      colors: {
        ocean: {
          bg: 'var(--bg)',
          surface: 'var(--surface)',
          hover: 'var(--surface-hover)',
          primary: 'var(--primary)',
          'primary-hover': 'var(--primary-hover)',
          accent: 'var(--accent)',
          text: 'var(--text)',
          muted: 'var(--text-muted)',
          border: 'var(--border)',
          'btn-text': 'var(--btn-text)',
        },
        // Remap legacy brand / limeaccent / navy utilities onto Oceanic Teal / Midnight Slate
        brand: {
          50: 'var(--surface-hover)',
          100: 'var(--surface-hover)',
          200: 'var(--border)',
          300: 'var(--accent)',
          400: 'var(--primary)',
          500: 'var(--primary)',
          600: 'var(--primary)',
          700: 'var(--primary-hover)',
          800: 'var(--primary-hover)',
          900: 'var(--text)',
          950: 'var(--bg)',
        },
        limeaccent: {
          300: 'var(--primary)',
          400: 'var(--accent)',
          500: 'var(--primary)',
        },
        navy: {
          950: 'var(--bg)',
          900: 'var(--text)',
          800: 'var(--text)',
          700: 'var(--text)',
          600: 'var(--text-muted)',
          500: 'var(--text-muted)',
        },
      },
      boxShadow: {
        soft: 'var(--shadow)',
        card: 'var(--shadow)',
        glow: 'var(--shadow)',
        limeglow: 'var(--shadow)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.8s linear infinite',
        float: 'float 4.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
