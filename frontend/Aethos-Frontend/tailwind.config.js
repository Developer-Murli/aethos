/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Manrope', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        ink: '#252522',
        muted: '#77766F',
        canvas: '#F4F1EB',
        brand: {
          50: '#FDF1EB',
          100: '#F8E7DE',
          500: '#E87948',
          600: '#D96536',
          700: '#B9512D',
        },
        sage: { 50: '#F1F5F1', 100: '#DDE8DE', 600: '#42735A' },
        lavender: { 50: '#F5F2F8', 100: '#E9E3F2', 600: '#695B85' },
      },
      boxShadow: {
        soft: '0 8px 30px rgba(45, 39, 29, 0.06)',
        panel: '0 1px 2px rgba(45, 39, 29, 0.035), 0 12px 30px rgba(45, 39, 29, 0.045)',
        float: '0 18px 48px rgba(45, 39, 29, 0.14)',
      },
      borderRadius: {
        'gk-card': '20px',
      },
    },
  },
  plugins: [],
};
