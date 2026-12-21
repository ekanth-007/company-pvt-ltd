/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#11120E',
          800: '#29311A',
        },
        brand: {
          blue: '#536414',
          cyan: '#C5DC32',
          teal: '#39742D',
        },
        surface: {
          canvas: '#F7F8F3',
          white: '#FFFFFF',
          border: '#E2E5DC',
        },
        ink: {
          primary: '#1B1E17',
          muted: '#666B60',
        },
        semantic: {
          canvas: 'var(--color-canvas)',
          surface: 'var(--color-surface)',
          text: 'var(--color-text)',
          muted: 'var(--color-muted)',
          border: 'var(--color-border)',
          primary: 'var(--color-primary)',
          'primary-hover': 'var(--color-primary-hover)',
          accent: 'var(--color-accent)',
          teal: 'var(--color-teal)',
          navy: 'var(--color-navy)',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        soft: '0 1px 2px 0 rgba(17, 18, 14, 0.04), 0 6px 18px -5px rgba(17, 18, 14, 0.08)',
        elevated: '0 18px 48px -16px rgba(17, 18, 14, 0.18), 0 4px 12px -4px rgba(17, 18, 14, 0.08)',
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.375rem',
      },
    },
  },
  plugins: [],
};
