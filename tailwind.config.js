/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#071B33',
          800: '#123B63',
        },
        brand: {
          blue: '#1769AA',
          cyan: '#18B6D9',
          teal: '#16A6A0',
        },
        surface: {
          canvas: '#F5F8FC',
          white: '#FFFFFF',
          border: '#E2E8F0',
        },
        ink: {
          primary: '#15263A',
          muted: '#64748B',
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
        soft: '0 1px 2px 0 rgba(7, 27, 51, 0.05), 0 4px 12px -2px rgba(7, 27, 51, 0.06)',
        elevated: '0 8px 24px -4px rgba(7, 27, 51, 0.10), 0 2px 6px -1px rgba(7, 27, 51, 0.06)',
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
