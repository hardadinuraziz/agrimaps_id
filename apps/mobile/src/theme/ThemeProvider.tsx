import React, { createContext, useContext, useState, useCallback } from 'react';
import { lightColors, darkColors, ThemeColors } from './colors';
import { radius, spacing, typography, animation } from './tokens';
import type { RadiusScale, SpacingScale, TypographyScale } from './tokens';

type ThemeContextValue = {
  isDark: boolean;
  colors: ThemeColors;
  radius: typeof radius;
  spacing: typeof spacing;
  typography: typeof typography;
  animation: typeof animation;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  colors: lightColors,
  radius,
  spacing,
  typography,
  animation,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);
  const toggleTheme = useCallback(() => setIsDark((d) => !d), []);
  const colors = isDark ? darkColors : lightColors;
  return (
    <ThemeContext.Provider value={{ isDark, colors, radius, spacing, typography, animation, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export type { RadiusScale, SpacingScale, TypographyScale };
