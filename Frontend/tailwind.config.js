/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./src/**/*.{html,js,jsx}",
    "./index.html"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // SoundSphere tokens: graphite ramp plus one amber accent
        sphere: {
          base:      'var(--sphere-base)',
          surface:   'var(--sphere-surface)',
          elevated:  'var(--sphere-elevated)',
          card:      'var(--sphere-card)',
          border:    'var(--sphere-border)',
          muted:     'var(--sphere-muted)',

          text:      'var(--sphere-text)',
          subtext:   'var(--sphere-subtext)',
          faded:     'var(--sphere-faded)',

          accent:        'var(--sphere-accent)',
          'accent-text': 'var(--sphere-accent-text)',
          'accent-ink':  'var(--sphere-accent-ink)',
          'accent-soft': 'var(--sphere-accent-soft)',

          success:   'var(--sphere-success)',
          warning:   'var(--sphere-warning)',
          danger:    'var(--sphere-danger)',
        }
      },
      boxShadow: {
        float: 'var(--shadow-float)',
      },
      transitionTimingFunction: {
        DEFAULT: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        enter: {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        spin: {
          to: { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        enter: 'enter 300ms cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [],
}
