/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        // Compass-inspired editorial serif for headlines only.
        serif: ['"Fraunces"', 'ui-serif', 'Georgia', 'serif'],
      },
      colors: {
        // "brand" = near-black ink scale (Compass-style monochrome, not purple).
        brand: {
          50: '#F7F7F5',
          100: '#EDEDE9',
          200: '#D9D9D3',
          300: '#B8B8AF',
          400: '#8C8C80',
          500: '#64645A',
          600: '#47473F',
          700: '#302F2A',
          800: '#1C1B18',
          900: '#0F0E0C',
        },
        // "accent" = muted moss green, used sparingly (a single quiet highlight, not a gradient).
        accent: {
          50: '#F2F5F0',
          100: '#E1E9DC',
          200: '#C3D3B9',
          400: '#7A9C67',
          500: '#5C7E49',
          600: '#48633A',
        },
      },
      boxShadow: {
        soft: '0 1px 2px rgb(15 14 12 / 0.04), 0 6px 20px -8px rgb(15 14 12 / 0.08)',
        card: '0 1px 2px rgb(15 14 12 / 0.03)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        'fade-in': { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        'scale-in': { '0%': { opacity: 0, transform: 'scale(0.96)' }, '100%': { opacity: 1, transform: 'scale(1)' } },
      },
      animation: {
        'fade-up': 'fade-up 0.6s cubic-bezier(0.16,1,0.3,1) both',
        'fade-in': 'fade-in 0.5s ease both',
        'scale-in': 'scale-in 0.18s cubic-bezier(0.16,1,0.3,1) both',
      },
    },
  },
  plugins: [],
};
