import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../../theme';
import { FontSize, FontWeight, Spacing } from '../../theme/tokens';
import { formatCurrency } from '../../utils/helpers';

const SIZE = 160;
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface SpendingRingProps {
  spent: number;
  budget: number;
  currency?: string;
  label?: string;
}

export function SpendingRing({ spent, budget, currency = 'INR', label = 'Budget' }: SpendingRingProps) {
  const { colors } = useTheme();
  const progress = useSharedValue(0);
  const pct = budget > 0 ? Math.min(spent / budget, 1) : 0;

  useEffect(() => {
    progress.value = withTiming(pct, { duration: 1200, easing: Easing.out(Easing.cubic) });
  }, [pct]);

  const color = pct >= 1 ? colors.accent.danger : pct >= 0.8 ? colors.accent.warning : colors.accent.primary;
  const strokeDashoffset = CIRCUMFERENCE * (1 - pct);

  return (
    <View style={styles.container}>
      <Svg width={SIZE} height={SIZE}>
        {/* Track */}
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={colors.border.default}
          strokeWidth={STROKE}
          fill="none"
          strokeLinecap="round"
        />
        {/* Progress */}
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={color}
          strokeWidth={STROKE}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          strokeDashoffset={strokeDashoffset}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.amount, { color: colors.text.primary }]}>
          {formatCurrency(spent, currency)}
        </Text>
        <Text style={[styles.label, { color: colors.text.muted }]}>{label}</Text>
        <Text style={[styles.pct, { color }]}>{Math.round(pct * 100)}%</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: SIZE,
    height: SIZE,
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  amount: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  label: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },
  pct: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.extrabold,
    marginTop: 2,
  },
});
