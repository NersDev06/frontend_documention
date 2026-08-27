/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        theme: {
          bg: 'var(--bg-main)',
          surface: 'var(--bg-surface)',
          surfaceHover: 'var(--bg-surface-hover)',
          glass: 'var(--bg-glass)',
          border: 'var(--border-color)',
          borderHover: 'var(--border-color-hover)',
          text: 'var(--text-primary)',
          muted: 'var(--text-muted)',
          primary: 'var(--color-primary)',
          primaryHover: 'var(--color-primary-hover)',
          accent: 'var(--color-accent)',
          accentGlow: 'var(--color-accent-glow)',
          terminal: 'var(--bg-terminal)',
          code: 'var(--bg-code)',
        },
      },
      backdropBlur: {
        xs: '2px',
        glass: '16px',
        heavy: '24px',
      },
      boxShadow: {
        glass: '0 8px 32px 0 var(--shadow-glass)',
        glow: '0 0 25px var(--color-accent-glow)',
        'glow-sm': '0 0 12px var(--color-accent-glow)',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        float: 'float 6s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
    },
  },
  plugins: [],
};
