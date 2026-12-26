export const radius = {
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
} as const;

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
  24: 96,
} as const;

export const typography = {
  xs: { fontSize: 12, fontWeight: '400' as const, lineHeight: 16 },
  sm: { fontSize: 14, fontWeight: '500' as const, lineHeight: 20 },
  base: { fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
  lg: { fontSize: 18, fontWeight: '500' as const, lineHeight: 24 },
  xl: { fontSize: 20, fontWeight: '600' as const, lineHeight: 28 },
  '2xl': { fontSize: 24, fontWeight: '700' as const, lineHeight: 32 },
  '3xl': { fontSize: 30, fontWeight: '800' as const, lineHeight: 36 },
} as const;

export const animation = {
  fast: 150,
  normal: 250,
  slow: 350,
} as const;

export type RadiusScale = keyof typeof radius;
export type SpacingScale = keyof typeof spacing;
export type TypographyScale = keyof typeof typography;
