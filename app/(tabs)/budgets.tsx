import React, { useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, StatusBar, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme';
import { Spacing, FontSize, FontWeight, Radii } from '../../src/theme/tokens';
import { Card } from '../../src/components/ui/Card';
import { useBudgetStore, useExpenseStore, useCategoryStore, useSettingsStore } from '../../src/stores';
import { useBudgetCheck } from '../../src/hooks/useDatabase';
import { formatCurrency } from '../../src/utils/helpers';

export default function BudgetsScreen() {
  const { colors, isDark } = useTheme();
  const { budgets } = useBudgetStore();
  const { categories } = useCategoryStore();
  const { baseCurrency } = useSettingsStore();
  const { getBudgetStatus } = useBudgetCheck();

  const getCategoryById = (id: string) => categories.find(c => c.id === id);

  const budgetStats = useMemo(() => {
    let totalLimit = 0;
    let totalSpent = 0;
    budgets.forEach(b => {
      if (b.isActive) {
        const status = getBudgetStatus(b.categoryId);
        if (status) {
          totalLimit += b.amount;
          totalSpent += status.spent;
        }
      }
    });
    const percentage = totalLimit > 0 ? totalSpent / totalLimit : 0;
    return { totalLimit, totalSpent, percentage };
  }, [budgets, getBudgetStatus]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]} edges={['top']}>
      {Platform.OS !== 'web' && <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />}

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text.primary }]}>Budgets</Text>
        </View>

        {/* Global Budget Health Card */}
        <Card style={styles.summaryCard} padding={Spacing.lg}>
          <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>Monthly Budget Limit</Text>
          <Text style={[styles.summaryVal, { color: colors.text.primary }]}>
            {formatCurrency(budgetStats.totalLimit, baseCurrency)}
          </Text>

          <View style={styles.progressContainer}>
            <View style={styles.progressBarWrapper}>
              <View style={[styles.progressBarBg, { backgroundColor: colors.background.tertiary }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      width: `${Math.min(budgetStats.percentage * 100, 100)}%`,
                      backgroundColor: budgetStats.percentage >= 1
                        ? colors.accent.danger
                        : budgetStats.percentage >= 0.8
                        ? colors.accent.warning
                        : colors.accent.success
                    }
                  ]}
                />
              </View>
              <Text style={[styles.progressPctText, { color: colors.text.secondary }]}>
                {Math.round(budgetStats.percentage * 100)}% Used
              </Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View>
              <Text style={[styles.statLabel, { color: colors.text.muted }]}>Spent</Text>
              <Text style={[styles.statVal, { color: colors.text.primary }]}>
                {formatCurrency(budgetStats.totalSpent, baseCurrency)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.statLabel, { color: colors.text.muted }]}>Remaining</Text>
              <Text style={[styles.statVal, { color: budgetStats.totalLimit - budgetStats.totalSpent >= 0 ? colors.text.positive : colors.text.negative }]}>
                {formatCurrency(Math.max(0, budgetStats.totalLimit - budgetStats.totalSpent), baseCurrency)}
              </Text>
            </View>
          </View>
        </Card>

        {/* Budget Envelopes */}
        <Text style={[styles.sectionTitle, { color: colors.text.secondary }]}>ENVELOPE BUDGETS</Text>

        {budgets.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="wallet-giftcard" size={48} color={colors.text.muted} />
            <Text style={[styles.emptyTitle, { color: colors.text.primary }]}>No active budgets</Text>
            <Text style={[styles.emptySubtitle, { color: colors.text.muted }]}>To create a budget, set a monthly limit inside category settings</Text>
          </View>
        ) : (
          budgets.map(b => {
            const status = getBudgetStatus(b.categoryId);
            const cat = getCategoryById(b.categoryId);
            if (!status || !cat) return null;

            return (
              <Card key={b.id} style={styles.envelopeCard} padding={Spacing.md}>
                <View style={styles.envelopeHeader}>
                  <View style={styles.envelopeLeft}>
                    <View style={[styles.envelopeIcon, { backgroundColor: `${cat.color}20` }]}>
                      <MaterialCommunityIcons name={(cat.icon as any) ?? 'tag'} size={20} color={cat.color} />
                    </View>
                    <Text style={[styles.envelopeName, { color: colors.text.primary }]}>{cat.name}</Text>
                  </View>
                  <Text style={[styles.envelopeLimit, { color: colors.text.primary }]}>
                    {formatCurrency(b.amount, baseCurrency)}
                  </Text>
                </View>

                {/* Progress bar */}
                <View style={[styles.envelopeBarBg, { backgroundColor: colors.background.tertiary }]}>
                  <View
                    style={[
                      styles.envelopeBarFill,
                      {
                        width: `${Math.min(status.pct * 100, 100)}%`,
                        backgroundColor: status.isOver
                          ? colors.accent.danger
                          : status.isWarning
                          ? colors.accent.warning
                          : colors.accent.success
                      }
                    ]}
                  />
                </View>

                <View style={styles.envelopeFooter}>
                  <Text style={[styles.envelopeSpent, { color: colors.text.secondary }]}>
                    Spent: {formatCurrency(status.spent, baseCurrency)}
                  </Text>
                  <Text style={[
                    styles.envelopeRemaining,
                    { color: status.isOver ? colors.accent.danger : colors.text.positive }
                  ]}>
                    {status.isOver
                      ? `Over by ${formatCurrency(status.spent - b.amount, baseCurrency)}`
                      : `${formatCurrency(b.amount - status.spent, baseCurrency)} left`
                    }
                  </Text>
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContainer: { padding: Spacing.base, gap: Spacing.md, paddingBottom: 100 },
  header: {
    paddingVertical: Spacing.sm,
  },
  title: { fontSize: FontSize.xl, fontWeight: FontWeight.bold },
  summaryCard: { gap: Spacing.xs },
  summaryLabel: { fontSize: FontSize.sm, fontWeight: FontWeight.medium },
  summaryVal: { fontSize: FontSize['3xl'], fontWeight: FontWeight.extrabold, marginBottom: Spacing.sm },
  progressContainer: { marginVertical: Spacing.sm },
  progressBarWrapper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  progressBarBg: { flex: 1, height: 8, borderRadius: Radii.full, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: Radii.full },
  progressPctText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(0,0,0,0.05)', paddingTop: Spacing.md, marginTop: Spacing.xs },
  statLabel: { fontSize: FontSize.xs },
  statVal: { fontSize: FontSize.body, fontWeight: FontWeight.bold },
  sectionTitle: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, letterSpacing: 1, marginTop: Spacing.md, marginBottom: Spacing.xs },
  envelopeCard: { gap: Spacing.md },
  envelopeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  envelopeLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  envelopeIcon: { width: 36, height: 36, borderRadius: Radii.sm, alignItems: 'center', justifyContent: 'center' },
  envelopeName: { fontSize: FontSize.body, fontWeight: FontWeight.semibold },
  envelopeLimit: { fontSize: FontSize.body, fontWeight: FontWeight.bold },
  envelopeBarBg: { height: 6, borderRadius: Radii.full, overflow: 'hidden' },
  envelopeBarFill: { height: '100%', borderRadius: Radii.full },
  envelopeFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  envelopeSpent: { fontSize: FontSize.xs },
  envelopeRemaining: { fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  emptyState: {
    alignItems: 'center', padding: Spacing['2xl'], marginTop: Spacing['2xl'],
    gap: Spacing.sm,
  },
  emptyTitle: { fontSize: FontSize.md, fontWeight: FontWeight.semibold },
  emptySubtitle: { fontSize: FontSize.sm, textAlign: 'center' },
});
