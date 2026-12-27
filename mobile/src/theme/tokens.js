/**
 * AccessWay Shared Design Tokens (Mobile)
 * Mirrors web/tailwind.config.js & web/src/styles/tokens.css
 */

export const STANDARD_COLORS = {
  navy: '#123B67',
  navyDark: '#0C2948',
  navyLight: '#1D528A',
  teal: '#167D8D',
  tealDark: '#0F5F6C',
  tealSoft: '#DDF2F5',
  bg: '#EAF3F9',
  surface: '#FFFFFF',
  ink: '#172B40',
  muted: '#4A627A',
  border: '#CBD9E6',
  ok: '#047857',
  okBg: '#ECFDF5',
  caution: '#B45309',
  cautionBg: '#FFFBEB',
  blocked: '#B91C1C',
  blockedBg: '#FEF2F2',
  white: '#FFFFFF',
  onNavy: '#FFFFFF',
  onTeal: '#FFFFFF',
  onBlocked: '#FFFFFF',
  field: '#6B8299',
};

export const HIGH_CONTRAST_COLORS = {
  navy: '#FFD600',
  navyDark: '#000000',
  navyLight: '#FFD600',
  teal: '#00E5FF',
  tealDark: '#00E5FF',
  tealSoft: '#1A1A1A',
  bg: '#000000',
  surface: '#121212',
  ink: '#FFFFFF',
  muted: '#E2E8F0',
  border: '#FFFFFF',
  ok: '#00FF88',
  okBg: '#062B1C',
  caution: '#FFD600',
  cautionBg: '#2D2400',
  blocked: '#FF5252',
  blockedBg: '#3B0A0A',
  white: '#FFFFFF',
  onNavy: '#000000',
  onTeal: '#000000',
  onBlocked: '#000000',
  field: '#FFFFFF',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

export const MIN_TOUCH_TARGET = 48;

export function getThemeColors(highContrast = false) {
  return highContrast ? HIGH_CONTRAST_COLORS : STANDARD_COLORS;
}

/** Plus Jakarta Sans weights (loaded with expo-font in App.js; falls back to the system font). */
export const FONTS = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};
