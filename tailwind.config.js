/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FAF7EF',
        ink: '#1B1B18',
        blueprint: {
          DEFAULT: '#2F5D8A',
          dark: '#213F5C',
          light: '#6C93B8',
        },
        progress: {
          green: '#3DA35D',
          yellow: '#E8C468',
        },
        alert: '#C1666B',
        line: '#958868',
      },
      fontFamily: {
        display: ['"Big Shoulders Display"', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
