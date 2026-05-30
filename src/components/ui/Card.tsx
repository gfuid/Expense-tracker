import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';
import { Radii, Spacing, FontSize, FontWeight, Shadows } from '../../theme/tokens';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: number;
  title?: string;
  subtitle?: string;
  rightElement?: React.ReactNode;
}

export function Card({ children, style, padding = Spacing.base, title, subtitle, rightElement }: CardProps) {
  const { colors, shadows, isDark } = useTheme();
  return (
    <View style={[
      styles.card,
      { backgroundColor: colors.background.card, padding, borderColor: colors.border.subtle },
      isDark ? shadows.sm : shadows.md,
      style,
    ]}>
      {(title || subtitle || rightElement) && (
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            {title && <Text style={[styles.title, { color: colors.text.primary }]}>{title}</Text>}
            {subtitle && <Text style={[styles.subtitle, { color: colors.text.muted }]}>{subtitle}</Text>}
          </View>
          {rightElement}
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  subtitle: {
    fontSize: FontSize.sm,
    marginTop: 2,
  },
});
