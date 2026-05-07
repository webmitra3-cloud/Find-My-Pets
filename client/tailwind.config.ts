import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        body: ['"Sora"', 'system-ui', 'sans-serif'],
        display: ['"Fraunces"', 'serif']
      },
      colors: {
        primary: '#F9B233',
        secondary: '#0B1823',
        accent: '#6CD4C5',
        ink: '#0B0B0F'
      }
    }
  },
  plugins: []
};

export default config;
