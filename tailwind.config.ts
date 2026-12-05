import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { ink: '#0E1526', brand: { DEFAULT: '#EA580C', light: '#FFF3E8', dark: '#C2410C' }, cream: '#FFF9F2', leaf: '#15803D' },
    fontFamily: { sans: ['ui-sans-system', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'] },
    boxShadow: { soft: '0 10px 40px rgba(14,21,38,.10)', card: '0 2px 14px rgba(14,21,38,.07)' },
  }},
  plugins: [],
};
export default config;
