import React, { useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert,
  StatusBar, ScrollView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, router } from 'expo-router';
import { useTheme } from '../../src/theme';
import { Spacing, FontSize, FontWeight, Radii } from '../../src/theme/tokens';
import { useExpenses } from '../../src/hooks/useDatabase';
import { useCategoryStore, useWalletStore, useSettingsStore } from '../../src/stores';
import { formatCurrency, formatDate } from '../../src/utils/helpers';
import { Card } from '../../src/components/ui/Card';

export default function ExpenseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, isDark } = useTheme();
  const { transactions, deleteExpense } = useExpenses();
  const { categories } = useCategoryStore();
  const { wallets } = useWalletStore();
  const { baseCurrency } = useSettingsStore();

  const txn = useMemo(() => transactions.find(t => t.id === id), [transactions, id]);
  const category = useMemo(() => txn ? categories.find(c => c.id === txn.categoryId) : null, [txn, categories]);
  const wallet = useMemo(() => txn ? wallets.find(w => w.id === txn.walletId) : null, [txn, wallets]);

  if (!txn) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        <View style={styles.centerContainer}>
          <Text style={[styles.errorText, { color: colors.text.secondary }]}>Transaction not found</Text>
          <TouchableOpacity style={[styles.backButton, { backgroundColor: colors.accent.primary }]} onPress={() => router.back()}>
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleDelete = () => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to permanently delete this transaction? This will restore the wallet balance.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteExpense(txn.id);
            router.back();
          },
        },
      ]
    );
  };

  const isExpense = txn.type === 'expense';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]} edges={['top']}>
      {Platform.OS !== 'web' && <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />}

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text.primary }]}>Details</Text>
        <TouchableOpacity onPress={handleDelete} style={styles.iconBtn}>
          <MaterialCommunityIcons name="delete" size={24} color={colors.accent.danger} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Main Amount Card */}
        <Card style={styles.amountCard} padding={Spacing.xl}>
          <View style={[styles.badge, { backgroundColor: isExpense ? `${colors.accent.danger}20` : `${colors.accent.success}20` }]}>
            <Text style={[styles.badgeText, { color: isExpense ? colors.accent.danger : colors.accent.success }]}>
              {txn.type.toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.amountText, { color: isExpense ? colors.text.negative : colors.text.positive }]}>
            {isExpense ? '-' : '+'}{formatCurrency(txn.amount, txn.currency ?? baseCurrency)}
          </Text>
          {txn.merchantName && (
            <Text style={[styles.merchantName, { color: colors.text.primary }]}>{txn.merchantName}</Text>
          )}
          <Text style={[styles.dateText, { color: colors.text.muted }]}>{formatDate(txn.date)}</Text>
        </Card>

        {/* Details List */}
        <View style={styles.detailsList}>
          {/* Category */}
          <View style={[styles.detailItem, { borderBottomColor: colors.border.default }]}>
            <Text style={[styles.detailLabel, { color: colors.text.muted }]}>Category</Text>
            <View style={styles.detailValueContainer}>
              <View style={[styles.iconWrapper, { backgroundColor: category ? `${category.color}20` : colors.background.secondary }]}>
                <MaterialCommunityIcons name={(category?.icon as any) ?? 'tag'} size={18} color={category?.color ?? colors.text.secondary} />
              </View>
              <Text style={[styles.detailValue, { color: colors.text.primary }]}>{category?.name ?? 'Uncategorized'}</Text>
            </View>
          </View>

          {/* Wallet */}
          <View style={[styles.detailItem, { borderBottomColor: colors.border.default }]}>
            <Text style={[styles.detailLabel, { color: colors.text.muted }]}>Wallet</Text>
            <View style={styles.detailValueContainer}>
              <View style={[styles.iconWrapper, { backgroundColor: wallet ? `${wallet.color}20` : colors.background.secondary }]}>
                <MaterialCommunityIcons name={(wallet?.icon as any) ?? 'wallet'} size={18} color={wallet?.color ?? colors.text.secondary} />
              </View>
              <Text style={[styles.detailValue, { color: colors.text.primary }]}>{wallet?.name ?? 'Unknown Wallet'}</Text>
            </View>
          </View>

          {/* Notes */}
          {txn.notes && (
            <View style={[styles.detailItem, { borderBottomColor: colors.border.default, flexDirection: 'column', alignItems: 'flex-start', gap: Spacing.sm }]}>
              <Text style={[styles.detailLabel, { color: colors.text.muted }]}>Note</Text>
              <Text style={[styles.notesText, { color: colors.text.primary }]}>{txn.notes}</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md },
  errorText: { fontSize: FontSize.md },
  backButton: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md, borderRadius: Radii.md },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.md,
  },
  headerTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  scrollContainer: { padding: Spacing.base, gap: Spacing.lg },
  amountCard: { alignItems: 'center', gap: Spacing.sm },
  badge: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: Radii.full },
  badgeText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  amountText: { fontSize: FontSize['3xl'], fontWeight: FontWeight.extrabold },
  merchantName: { fontSize: FontSize.lg, fontWeight: FontWeight.semibold },
  dateText: { fontSize: FontSize.sm },
  detailsList: { gap: Spacing.md },
  detailItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  detailLabel: { fontSize: FontSize.body },
  detailValueContainer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  iconWrapper: { width: 32, height: 32, borderRadius: Radii.sm, alignItems: 'center', justifyContent: 'center' },
  detailValue: { fontSize: FontSize.body, fontWeight: FontWeight.medium },
  notesText: { fontSize: FontSize.body, lineHeight: 22 },
});
