// mobile/src/lib/theme.ts

export const DESIGN_TOKENS = {
  colors: {
    darkCanvas: '#060606',
    raisedSurface: '#121215',
    cardSurface: '#17171c',
    primaryAccent: '#0097b2',
    accentHover: '#00b4d8',
    successAccent: '#00df81',
    dangerAccent: '#ff4a6e',
    mutedText: '#8e8ea0',
    secondaryText: '#8e8ea0',
    primaryText: '#f4f4f5',
    borderDefault: '#26262a',
    borderSubtle: '#26262a',
    success: '#00df81',
    danger: '#ff4a6e',
  },
  typography: {
    fontArabic: 'IBM Plex Sans Arabic',
    fontEnglish: 'Plus Jakarta Sans',
  },
  spacing: {
    orbitDockHeight: 64,
    touchTargetMin: 44,
  },
};

export const colors = {
  darkCanvas: '#060606',
  raisedSurface: '#121215',
  cardSurface: '#17171c',
  card: '#18181b',
  surface: '#121215',
  canvas: '#060606',
  primary: '#0097b2',
  primaryAccent: '#0097b2',
  accentHover: '#00b4d8',
  success: '#00df81',
  successAccent: '#00df81',
  danger: '#ff4a6e',
  dangerAccent: '#ff4a6e',
  muted: '#8e8ea0',
  mutedText: '#8e8ea0',
  text: '#ffffff',
  primaryText: '#f4f4f5',
  border: '#27272a',
  borderDefault: '#26262a',
  white: '#ffffff',
  black: '#000000',
  transparent: 'transparent',
};

export const themes = {
  dark: {
    background: '#060606',
    canvas: '#060606',
    surface: '#121215',
    card: '#18181b',
    border: '#27272a',
    borderDefault: '#26262a',
    primary: '#0097b2',
    primaryAccent: '#0097b2',
    text: '#ffffff',
    primaryText: '#f4f4f5',
    mutedText: '#8e8ea0',
    danger: '#ff4a6e',
    success: '#00df81',
  },
  light: {
    background: '#ffffff',
    canvas: '#ffffff',
    surface: '#f4f4f5',
    card: '#ffffff',
    border: '#e4e4e7',
    borderDefault: '#e4e4e7',
    primary: '#00708d',
    primaryAccent: '#00708d',
    text: '#09090b',
    primaryText: '#09090b',
    mutedText: '#71717a',
    danger: '#ef4444',
    success: '#10b981',
  },
};

export type ThemeMode = 'dark' | 'light';
export type Theme = typeof themes.dark;
