import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        nexus: {
          50: '#f8f7ff',
          100: '#f0edff',
          200: '#e6dcff',
          300: '#d1b3ff',
          400: '#b885ff',
          500: '#9d5cff',
          600: '#8B3DFF',
          700: '#7a2ed6',
          800: '#6321b5',
          900: '#4a1a7f',
        },
        dark: {
          bg: '#0f0f0f',
          surface: '#1a1a1a',
          border: '#2a2a2a',
        },
      },
      fontFamily: {
        sans: ['system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
  darkMode: 'class',
}
export default config
