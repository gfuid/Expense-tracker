import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { FontSize, FontWeight, Spacing, Radii } from '../../theme/tokens';
import { formatCurrency, formatDate, formatDateShort } from '../../utils/helpers';
import type { Transaction } from '../../db/schema';

interface TransactionRowProps {
  transaction: Transaction;
  categoryName?: string;
  categoryIcon?: string;
  categoryColor?: string;
  onPress?: () => void;
  onLongPress?: () => void;
  blurred?: boolean;
}

export function TransactionRow({
  transaction, categoryName, categoryIcon, categoryColor, onPress, onLongPress, blurred,
}: TransactionRowProps) {
  const { colors } = useTheme();
  const isExpense = transaction.type === 'expense';
  const isIncome = transaction.type === 'income';
  const amountColor = isIncome ? colors.accent.success : colors.text.negative;
  const prefix = isIncome ? '+' : '-';

  return (
    <TouchableOpacity
      style={[styles.row, { backgroundColor: colors.background.card, borderColor: colors.border.subtle }]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}
    >
      {/* Icon */}
      <View style={[styles.iconWrap, { backgroundColor: categoryColor ? `${categoryColor}20` : colors.background.tertiary }]}>
        <MaterialCommunityIcons
          name={(categoryIcon as any) ?? 'tag'}
          size={22}
          color={categoryColor ?? colors.text.muted}
        />
      </View>
      {/* Content */}
      <View style={styles.content}>
        <Text style={[styles.category, { color: colors.text.primary }]} numberOfLines={1}>
          {categoryName ?? 'Uncategorised'}
        </Text>
        {transaction.notes ? (
          <Text style={[styles.notes, { color: colors.text.muted }]} numberOfLines={1}>
            {transaction.notes}
          </Text>
        ) : null}
      </View>
      {/* Right */}
      <View style={styles.right}>
        <Text style={[styles.amount, { color: amountColor }]}>
          {blurred ? '••••' : `${prefix}${formatCurrency(transaction.amount ?? 0, transaction.currency ?? 'INR')}`}
        </Text>
        <Text style={[styles.date, { color: colors.text.muted }]}>
          {formatDateShort(transaction.date)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderRadius: Radii.card,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    gap: Spacing.md,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  category: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium,
  },
  notes: {
    fontSize: FontSize.sm,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
  },
  date: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },
});
