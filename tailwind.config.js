/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./**/*.{js,ts,jsx,tsx}",
    "!./node_modules/**",
    "!./motion/**",
  ],
  theme: {
    extend: {
      colors: {
        // RUNA 2.0 — Ateliê Papel & Nanquim (Light Mode)
        paper: {
          DEFAULT: '#F5F0E6',
          elevated: '#FAF7F2',
          subtle: '#EBE4D7',
        },
        ink: {
          primary: '#1A1817',
          hover: '#2D2926',
          secondary: '#57524C',
          muted: '#8C857D',
        },
        'border-subtle': '#DDD5C7',
        'border-input': '#D6CFC4',
        'border-strong': '#1A1817',

        // RUNA 2.0 — Caderno Carvão (Dark Mode)
        charcoal: {
          bg: '#161413',
          surface: '#1F1C1A',
          hover: '#2A2623',
          border: '#332E2B',
        },

        // Semântica dessaturada
        semantic: {
          success: '#2E6F4E',
          'success-bg': '#E3EFE8',
          warning: '#B4690E',
          'warning-bg': '#F7EBDA',
          danger: '#B8382C',
          'danger-bg': '#F8E3E0',
          info: '#355C7D',
          'info-bg': '#E4ECF2',
        },

        // Aliases retrocompatíveis mapeados para Caderno Carvão
        'elite-black': '#161413',
        'elite-dark': '#1F1C1A',
        'elite-gray': '#2A2623',

        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
      },
      fontFamily: {
        display: ["'Fraunces'", 'Georgia', 'serif'],
        serif: ["'Fraunces'", 'Georgia', 'serif'],
        sans: ["'Plus Jakarta Sans'", 'system-ui', 'sans-serif'],
        mono: ["'JetBrains Mono'", 'monospace'],
      },
      borderRadius: {
        'runa-xs': '6px',
        'runa-sm': '10px',
        'runa-md': '14px',
        'runa-lg': '20px',
        'runa-pill': '9999px',
      },
      boxShadow: {
        'runa-card': '0 2px 0 0 #DDD5C7',
        'runa-card-dark': '0 2px 0 0 #332E2B',
        'ink-btn': '3px 3px 0 0 rgba(26, 24, 23, 0.22)',
        'ink-sm': '2px 2px 0 0 #1A1817',
        'ink-md': '4px 4px 0 0 #1A1817',
        'ink-lg': '6px 6px 0 0 #1A1817',
        'ink-sm-dark': '2px 2px 0 0 #0A0908',
        'ink-md-dark': '4px 4px 0 0 #0A0908',
        'ink-lg-dark': '6px 6px 0 0 #0A0908',
      },
      transitionTimingFunction: {
        atelier: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
