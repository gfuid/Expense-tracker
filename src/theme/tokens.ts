// Design Token System — ExpenseTracker Pro
// Supports: light | dark | amoled variants

export const Palette = {
  // Brand
  blue500: '#2563EB',
  blue400: '#3B82F6',
  blue300: '#60A5FA',
  // Success
  emerald600: '#059669',
  emerald500: '#10B981',
  emerald400: '#34D399',
  // Danger
  red600: '#DC2626',
  red500: '#EF4444',
  red400: '#F87171',
  // Warning
  amber600: '#D97706',
  amber500: '#F59E0B',
  amber400: '#FCD34D',
  // Purple accent
  violet500: '#7C3AED',
  violet400: '#8B5CF6',
  violet300: '#A78BFA',
  // Neutrals — Light
  white: '#FFFFFF',
  slate50: '#F8FAFC',
  slate100: '#F1F5F9',
  slate200: '#E2E8F0',
  slate300: '#CBD5E1',
  slate400: '#94A3B8',
  slate500: '#64748B',
  slate600: '#475569',
  slate700: '#334155',
  slate800: '#1E293B',
  slate900: '#0F172A',
  slate950: '#020617',
  black: '#000000',
} as const;

export type ColorScheme = 'light' | 'dark' | 'amoled';

export const Tokens = {
  light: {
    background: {
      primary: Palette.white,
      secondary: Palette.slate50,
      tertiary: Palette.slate100,
      card: Palette.white,
      overlay: 'rgba(15, 23, 42, 0.5)',
    },
    accent: {
      primary: Palette.blue500,
      primaryLight: '#EFF6FF',
      success: Palette.emerald600,
      successLight: '#ECFDF5',
      danger: Palette.red600,
      dangerLight: '#FEF2F2',
      warning: Palette.amber600,
      warningLight: '#FFFBEB',
    },
    text: {
      primary: Palette.slate900,
      secondary: Palette.slate600,
      muted: Palette.slate400,
      inverse: Palette.white,
      positive: Palette.emerald600,
      negative: Palette.red600,
    },
    border: {
      default: Palette.slate200,
      subtle: Palette.slate100,
    },
    tab: {
      background: Palette.white,
      border: Palette.slate200,
      active: Palette.blue500,
      inactive: Palette.slate400,
    },
  },
  dark: {
    background: {
      primary: Palette.slate900,
      secondary: Palette.slate800,
      tertiary: Palette.slate700,
      card: Palette.slate800,
      overlay: 'rgba(0, 0, 0, 0.6)',
    },
    accent: {
      primary: Palette.blue400,
      primaryLight: 'rgba(59,130,246,0.15)',
      success: Palette.emerald500,
      successLight: 'rgba(16,185,129,0.15)',
      danger: Palette.red500,
      dangerLight: 'rgba(239,68,68,0.15)',
      warning: Palette.amber500,
      warningLight: 'rgba(245,158,11,0.15)',
    },
    text: {
      primary: Palette.slate50,
      secondary: Palette.slate400,
      muted: Palette.slate600,
      inverse: Palette.slate900,
      positive: Palette.emerald500,
      negative: Palette.red500,
    },
    border: {
      default: Palette.slate700,
      subtle: Palette.slate800,
    },
    tab: {
      background: Palette.slate900,
      border: Palette.slate700,
      active: Palette.blue400,
      inactive: Palette.slate400,
    },
  },
  amoled: {
    background: {
      primary: Palette.black,
      secondary: '#0A0A0A',
      tertiary: '#111111',
      card: '#0D0D0D',
      overlay: 'rgba(0, 0, 0, 0.8)',
    },
    accent: {
      primary: Palette.blue400,
      primaryLight: 'rgba(59,130,246,0.12)',
      success: Palette.emerald500,
      successLight: 'rgba(16,185,129,0.12)',
      danger: Palette.red500,
      dangerLight: 'rgba(239,68,68,0.12)',
      warning: Palette.amber500,
      warningLight: 'rgba(245,158,11,0.12)',
    },
    text: {
      primary: Palette.white,
      secondary: Palette.slate400,
      muted: Palette.slate700,
      inverse: Palette.black,
      positive: Palette.emerald500,
      negative: Palette.red500,
    },
    border: {
      default: '#1A1A1A',
      subtle: '#0F0F0F',
    },
    tab: {
      background: Palette.black,
      border: '#1A1A1A',
      active: Palette.blue400,
      inactive: Palette.slate500,
    },
  },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
  '5xl': 64,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  card: 16,
  lg: 20,
  xl: 24,
  full: 9999,
} as const;

export const FontSize = {
  xs: 11,
  sm: 13,
  body: 15,
  md: 17,
  lg: 19,
  xl: 22,
  '2xl': 26,
  '3xl': 32,
  '4xl': 40,
  display: 48,
} as const;

export const FontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  extrabold: '800' as const,
};

export const Shadows = {
  light: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 4,
      elevation: 2,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 4,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 24,
      elevation: 8,
    },
  },
  dark: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 2,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.4,
      shadowRadius: 12,
      elevation: 4,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.5,
      shadowRadius: 24,
      elevation: 8,
    },
  },
};

export interface ThemeTokens {
  background: {
    primary: string;
    secondary: string;
    tertiary: string;
    card: string;
    overlay: string;
  };
  accent: {
    primary: string;
    primaryLight: string;
    success: string;
    successLight: string;
    danger: string;
    dangerLight: string;
    warning: string;
    warningLight: string;
  };
  text: {
    primary: string;
    secondary: string;
    muted: string;
    inverse: string;
    positive: string;
    negative: string;
  };
  border: {
    default: string;
    subtle: string;
  };
  tab: {
    background: string;
    border: string;
    active: string;
    inactive: string;
  };
}
