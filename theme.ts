/* ════════════════════════════════════════════════════════════════════
   SISTEMA DE DESIGN E PADRONIZAÇÃO DE TEMA (THEME DESIGN TOKENS)
   Runa 2.0 — Ateliê Papel & Nanquim
════════════════════════════════════════════════════════════════════ */

export const theme = {
  colors: {
    // Light Mode — Papel Algodão & Tinta Nanquim
    paper: '#F5F0E6',
    paperElevated: '#FAF7F2',
    paperSubtle: '#EBE4D7',
    inkPrimary: '#1A1817',
    inkHover: '#2D2926',
    inkSecondary: '#57524C',
    inkMuted: '#8C857D',
    borderSubtle: '#DDD5C7',
    borderInput: '#D6CFC4',
    borderStrong: '#1A1817',

    // Dark Mode — Caderno Carvão
    darkBg: '#161413',
    darkSurface: '#1F1C1A',
    darkSurfaceHover: '#2A2623',
    darkInk: '#F5F0E6',
    darkBorder: '#332E2B',

    // Aliases legados (mantidos para compatibilidade)
    black: '#1A1817',
    dark: '#161413',
    grayDark: '#1F1C1A',
    offwhite: '#F5F0E6',
    white: '#FAF7F2',
    border: '#DDD5C7',
    borderLight: '#DDD5C7',
    borderDark: '#332E2B',
    borderFocus: '#1A1817',
    textPrimary: '#1A1817',
    textSecondary: '#57524C',
    textMuted: '#8C857D',
    textFaint: '#B5AEA5',
    brandPrimary: '#1A1817',
    brandPrimaryHover: '#2D2926',
    brandSecondary: '#57524C',

    // Semântica dessaturada (Ateliê)
    success: '#2E6F4E',
    successBg: '#E3EFE8',
    warning: '#B4690E',
    warningBg: '#F7EBDA',
    danger: '#B8382C',
    dangerBg: '#F8E3E0',
    info: '#355C7D',
    infoBg: '#E4ECF2',
  },

  fonts: {
    display: "'Fraunces', Georgia, serif",
    serif: "'Fraunces', Georgia, serif",
    body: "'Plus Jakarta Sans', system-ui, sans-serif",
    mono: "'JetBrains Mono', monospace",
    // Fontes de presets do documento do cliente
    playfair: "'Playfair Display', serif",
    syne: "'Syne', sans-serif",
    montserrat: "'Montserrat', sans-serif",
  },

  radii: {
    xs: '6px',
    sm: '10px',
    md: '14px',
    lg: '20px',
    pill: '9999px',
  },

  shadows: {
    card: '0 2px 0 0 #DDD5C7',
    inkBtn: '3px 3px 0 0 rgba(26, 24, 23, 0.22)',
    inkSm: '2px 2px 0 0 #1A1817',
    inkMd: '4px 4px 0 0 #1A1817',
    inkLg: '6px 6px 0 0 #1A1817',
    focusRing: '0 0 0 3px rgba(26, 24, 23, 0.08)',
  },

  transitions: {
    fast: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
    normal: 'all 220ms cubic-bezier(0.22, 1, 0.36, 1)',
    smooth: 'all 240ms cubic-bezier(0.22, 1, 0.36, 1)',
  },
};
