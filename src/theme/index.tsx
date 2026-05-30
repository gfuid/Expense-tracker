import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { Tokens, Shadows, type ThemeTokens, type ColorScheme } from './tokens';

interface ThemeContextValue {
  colors: ThemeTokens;
  shadows: typeof Shadows.dark;
  scheme: ColorScheme;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children, override }: { children: React.ReactNode; override?: ColorScheme }) {
  const systemScheme = useColorScheme();

  const scheme: ColorScheme = useMemo(() => {
    if (override) return override;
    return systemScheme === 'dark' ? 'dark' : 'light';
  }, [systemScheme, override]);

  const value = useMemo<ThemeContextValue>(() => ({
    colors: Tokens[scheme],
    shadows: scheme === 'light' ? Shadows.light : Shadows.dark,
    scheme,
    isDark: scheme !== 'light',
  }), [scheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
