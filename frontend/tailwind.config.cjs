/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#142c38',
        muted: '#5c717c',
        line: '#dce6e9',
        canvas: '#f3f7f8',
        brand: { 50: '#edf9f6', 100: '#d5f2eb', 200: '#ade5d8', 500: '#148b7c', 600: '#0f766e', 700: '#115e59', 900: '#134e4a' },
      },
      boxShadow: { panel: '0 2px 6px rgba(16,44,57,.035)' },
      fontFamily: { sans: ['"DM Sans Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
