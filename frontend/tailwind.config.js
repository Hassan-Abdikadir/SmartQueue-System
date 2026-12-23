/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        brand: {
          purple: '#5900E8',
          violet: '#9200F5',
          orange: '#FF6500',
          amber: '#FFB000',
        },
        v30: {
          bg: '#070512',
          surface: '#0E0A21',
          elevated: '#161030',
          border: 'rgba(146, 0, 245, 0.18)',
        },
      },
      boxShadow: {
        ember: '0 12px 35px -8px rgba(255, 101, 0, 0.45)',
        royal: '0 12px 35px -8px rgba(89, 0, 232, 0.5)',
        glass: '0 24px 60px -15px rgba(0, 0, 0, 0.65)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        float: 'float 6s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
};
