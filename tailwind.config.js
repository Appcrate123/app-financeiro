/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#1C4587', light: '#2d5fa8', dark: '#153570' },
        success: { DEFAULT: '#274E13', bg: '#D9EAD3' },
        danger:  { DEFAULT: '#660000', bg: '#F4CCCC' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] }
    }
  },
  plugins: []
}
