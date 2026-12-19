/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50:  '#f0f7f0',
          100: '#d9eeda',
          200: '#b3ddb5',
          300: '#7ec482',
          400: '#4fa855',
          500: '#2d8b34',
          600: '#1e6e26',
          700: '#175520',
          800: '#13431b',
          900: '#0f3717',
        },
        navy: {
          50:  '#f0f4ff',
          100: '#dde5ff',
          200: '#c2cfff',
          300: '#9daeff',
          400: '#7484fc',
          500: '#4f5ef8',
          600: '#3540ee',
          700: '#2a31d4',
          800: '#242aab',
          900: '#1a1e6e',
          950: '#10133f',
        },
        teal: {
          50:  '#f0fdfc',
          100: '#ccfbf5',
          200: '#99f6ec',
          300: '#5eead8',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0,0,0,0.07), 0 1px 2px -1px rgba(0,0,0,0.07)',
        'card-md': '0 4px 6px -1px rgba(0,0,0,0.08), 0 2px 4px -2px rgba(0,0,0,0.08)',
        'card-lg': '0 10px 15px -3px rgba(0,0,0,0.08), 0 4px 6px -4px rgba(0,0,0,0.08)',
      }
    },
  },
  plugins: [],
}
