import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, RefreshControl, StatusBar, Platform,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '../../src/theme';
import { Spacing, FontSize, FontWeight, Radii } from '../../src/theme/tokens';
import { Card } from '../../src/components/ui/Card';
import { SpendingRing } from '../../src/components/ui/SpendingRing';
import { TransactionRow } from '../../src/components/ui/TransactionRow';
import { AddExpenseModal } from '../../src/components/AddExpenseModal';
import { useExpenseStore, useWalletStore, useCategoryStore, useBudgetStore, useSettingsStore } from '../../src/stores';
import { useInitDatabase, useBudgetCheck } from '../../src/hooks/useDatabase';
import { formatCurrency, formatCompact, getCurrentMonthRange, formatDate } from '../../src/utils/helpers';
import { format } from 'date-fns';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const { colors, isDark } = useTheme();
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [addType, setAddType] = useState<'expense' | 'income'>('expense');
  const [refreshing, setRefreshing] = useState(false);
  const [privacyBlur, setPrivacyBlur] = useState(false);

  useInitDatabase();

  const { transactions } = useExpenseStore();
  const { wallets } = useWalletStore();
  const { categories } = useCategoryStore();
  const { budgets } = useBudgetStore();
  const { baseCurrency, userName } = useSettingsStore();
  const { getBudgetStatus } = useBudgetCheck();

  const { start, end } = getCurrentMonthRange();

  const monthlyTransactions = useMemo(() =>
    transactions.filter(t => t.date >= start && t.date <= end),
    [transactions, start, end]
  );

  const monthlyExpenses = useMemo(() =>
    monthlyTransactions.filter(t => t.type === 'expense').reduce((s, t) => s + (t.amount ?? 0), 0),
    [monthlyTransactions]
  );

  const monthlyIncome = useMemo(() =>
    monthlyTransactions.filter(t => t.type === 'income').reduce((s, t) => s + (t.amount ?? 0), 0),
    [monthlyTransactions]
  );

  const netWorth = useMemo(() =>
    wallets.reduce((s, w) => s + (w.balance ?? 0), 0),
    [wallets]
  );

  const todaySpend = useMemo(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return transactions.filter(t => t.date === today && t.type === 'expense').reduce((s, t) => s + (t.amount ?? 0), 0);
  }, [transactions]);

  const recent = transactions.slice(0, 5);

  const getCategoryById = (id: string) => categories.find(c => c.id === id);

  const totalBudget = budgets.reduce((s, b) => s + (b.amount ?? 0), 0);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await new Promise(r => setTimeout(r, 500));
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]} edges={['top']}>
      {Platform.OS !== 'web' && <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />}

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: colors.text.muted }]}>{greeting()}</Text>
            <Text style={[styles.name, { color: colors.text.primary }]}>
              {userName || 'ExpenseTracker Pro'}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: colors.background.secondary }]}
              onPress={() => setPrivacyBlur(v => !v)}
            >
              <MaterialCommunityIcons
                name={privacyBlur ? 'eye-off' : 'eye'}
                size={20}
                color={colors.text.secondary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: colors.background.secondary }]}
              onPress={() => router.push('/settings')}
            >
              <MaterialCommunityIcons name="cog" size={20} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Net Worth Card */}
        <View style={[styles.netWorthCard, { backgroundColor: colors.accent.primary }]}>
          <View style={styles.netWorthInner}>
            <View>
              <Text style={styles.netWorthLabel}>Net Worth</Text>
              <Text style={styles.netWorthAmount}>
                {privacyBlur ? '••••••' : formatCompact(netWorth, baseCurrency)}
              </Text>
              <Text style={styles.netWorthSub}>
                {wallets.length} wallet{wallets.length !== 1 ? 's' : ''}
              </Text>
            </View>
            <View style={styles.netWorthRight}>
              <View style={styles.netWorthStat}>
                <MaterialCommunityIcons name="arrow-up-circle" size={16} color="rgba(255,255,255,0.8)" />
                <Text style={styles.netWorthStatLabel}>Income</Text>
                <Text style={styles.netWorthStatValue}>
                  {privacyBlur ? '••••' : formatCompact(monthlyIncome, baseCurrency)}
                </Text>
              </View>
              <View style={styles.netWorthStat}>
                <MaterialCommunityIcons name="arrow-down-circle" size={16} color="rgba(255,255,255,0.8)" />
                <Text style={styles.netWorthStatLabel}>Spent</Text>
                <Text style={styles.netWorthStatValue}>
                  {privacyBlur ? '••••' : formatCompact(monthlyExpenses, baseCurrency)}
                </Text>
              </View>
            </View>
          </View>
          {/* Decorative circles */}
          <View style={styles.decorCircle1} />
          <View style={styles.decorCircle2} />
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          {[
            { icon: 'minus-circle', label: 'Expense', color: colors.accent.danger, type: 'expense' as const },
            { icon: 'plus-circle', label: 'Income', color: colors.accent.success, type: 'income' as const },
            { icon: 'swap-horizontal', label: 'Transfer', color: colors.accent.warning, type: 'expense' as const },
            { icon: 'camera', label: 'Scan', color: colors.accent.primary, type: 'expense' as const },
          ].map(({ icon, label, color, type }) => (
            <TouchableOpacity
              key={label}
              style={[styles.quickAction, { backgroundColor: colors.background.card }]}
              onPress={() => {
                setAddType(type);
                setAddModalVisible(true);
              }}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: `${color}20` }]}>
                <MaterialCommunityIcons name={icon as any} size={24} color={color} />
              </View>
              <Text style={[styles.quickActionLabel, { color: colors.text.secondary }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Today's Spending */}
        <View style={styles.row}>
          <Card style={styles.todayCard} padding={Spacing.lg}>
            <Text style={[styles.sectionTitle, { color: colors.text.muted }]}>TODAY</Text>
            <Text style={[styles.todayAmount, { color: colors.text.primary }]}>
              {privacyBlur ? '••••' : formatCurrency(todaySpend, baseCurrency)}
            </Text>
            <Text style={[styles.todayLabel, { color: colors.text.muted }]}>spent today</Text>
          </Card>
          <Card style={styles.ringCard} padding={Spacing.md}>
            <SpendingRing
              spent={monthlyExpenses}
              budget={totalBudget}
              currency={baseCurrency}
              label="Monthly"
            />
          </Card>
        </View>

        {/* Budget Health */}
        {budgets.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: colors.text.primary }]}>Budget Health</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: Spacing.sm }}>
              {budgets.slice(0, 6).map(budget => {
                const status = getBudgetStatus(budget.categoryId);
                const cat = getCategoryById(budget.categoryId);
                if (!status) return null;
                return (
                  <View key={budget.id} style={[styles.budgetChip, { backgroundColor: colors.background.card, borderColor: colors.border.default }]}>
                    <View style={[styles.budgetChipIcon, { backgroundColor: cat ? `${cat.color}20` : colors.background.tertiary }]}>
                      <MaterialCommunityIcons name={(cat?.icon as any) ?? 'tag'} size={16} color={cat?.color ?? colors.text.muted} />
                    </View>
                    <Text style={[styles.budgetChipName, { color: colors.text.primary }]} numberOfLines={1}>{cat?.name ?? 'Budget'}</Text>
                    <View style={[styles.budgetBar, { backgroundColor: colors.background.tertiary }]}>
                      <View style={[
                        styles.budgetBarFill,
                        {
                          width: `${Math.min(status.pct * 100, 100)}%`,
                          backgroundColor: status.isOver ? colors.accent.danger : status.isWarning ? colors.accent.warning : colors.accent.success,
                        }
                      ]} />
                    </View>
                    <Text style={[styles.budgetChipPct, { color: status.isOver ? colors.accent.danger : colors.text.muted }]}>
                      {Math.round(status.pct * 100)}%
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Recent Transactions */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionHeader, { color: colors.text.primary }]}>Recent</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/expenses')}>
              <Text style={[styles.seeAll, { color: colors.accent.primary }]}>See All</Text>
            </TouchableOpacity>
          </View>
          {recent.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: colors.background.secondary }]}>
              <MaterialCommunityIcons name="receipt" size={40} color={colors.text.muted} />
              <Text style={[styles.emptyTitle, { color: colors.text.primary }]}>No transactions yet</Text>
              <Text style={[styles.emptySubtitle, { color: colors.text.muted }]}>Tap the + button to add your first expense</Text>
            </View>
          ) : (
            recent.map(t => {
              const cat = getCategoryById(t.categoryId);
              return (
                <TransactionRow
                  key={t.id}
                  transaction={t}
                  categoryName={cat?.name}
                  categoryIcon={cat?.icon}
                  categoryColor={cat?.color}
                  blurred={privacyBlur}
                  onPress={() => router.push(`/expense/${t.id}`)}
                />
              );
            })
          )}
        </View>

        {/* Wallet Summary */}
        {wallets.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: colors.text.primary }]}>Wallets</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: Spacing.sm }}>
              {wallets.map(w => (
                <View key={w.id} style={[styles.walletCard, { backgroundColor: colors.background.card, borderColor: colors.border.subtle }]}>
                  <View style={[styles.walletCardIcon, { backgroundColor: `${w.color}20` }]}>
                    <MaterialCommunityIcons name={(w.icon as any) ?? 'wallet'} size={22} color={w.color} />
                  </View>
                  <Text style={[styles.walletCardName, { color: colors.text.secondary }]}>{w.name}</Text>
                  <Text style={[styles.walletCardBalance, { color: colors.text.primary }]}>
                    {privacyBlur ? '••••' : formatCurrency(w.balance ?? 0, w.currency ?? 'INR')}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.accent.primary }]}
        onPress={() => { setAddType('expense'); setAddModalVisible(true); }}
        activeOpacity={0.85}
      >
        <MaterialCommunityIcons name="plus" size={30} color="#fff" />
      </TouchableOpacity>

      <AddExpenseModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        initialType={addType}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.base, paddingTop: Spacing.sm, paddingBottom: Spacing.md,
  },
  greeting: { fontSize: FontSize.sm },
  name: { fontSize: FontSize.xl, fontWeight: FontWeight.bold },
  headerActions: { flexDirection: 'row', gap: Spacing.sm },
  iconBtn: { width: 40, height: 40, borderRadius: Radii.full, alignItems: 'center', justifyContent: 'center' },

  netWorthCard: {
    marginHorizontal: Spacing.base, borderRadius: Radii.card * 1.5,
    padding: Spacing.xl, marginBottom: Spacing.lg, overflow: 'hidden',
  },
  netWorthInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  netWorthLabel: { color: 'rgba(255,255,255,0.7)', fontSize: FontSize.sm, fontWeight: FontWeight.medium },
  netWorthAmount: { color: '#fff', fontSize: FontSize['3xl'], fontWeight: FontWeight.extrabold, marginVertical: Spacing.xs },
  netWorthSub: { color: 'rgba(255,255,255,0.6)', fontSize: FontSize.xs },
  netWorthRight: { gap: Spacing.md },
  netWorthStat: { alignItems: 'center', gap: 2 },
  netWorthStatLabel: { color: 'rgba(255,255,255,0.7)', fontSize: FontSize.xs },
  netWorthStatValue: { color: '#fff', fontSize: FontSize.body, fontWeight: FontWeight.bold },
  decorCircle1: { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.08)', right: -20, top: -30 },
  decorCircle2: { position: 'absolute', width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.05)', right: 50, bottom: -30 },

  quickActions: {
    flexDirection: 'row', paddingHorizontal: Spacing.base, gap: Spacing.sm, marginBottom: Spacing.base,
  },
  quickAction: {
    flex: 1, alignItems: 'center', padding: Spacing.md, borderRadius: Radii.card,
  },
  quickActionIcon: { width: 44, height: 44, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xs },
  quickActionLabel: { fontSize: FontSize.xs, fontWeight: FontWeight.medium },

  row: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.base, marginBottom: Spacing.base },
  todayCard: { flex: 1.5, justifyContent: 'center' },
  ringCard: { alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: FontSize.xs, fontWeight: FontWeight.semibold, letterSpacing: 1, marginBottom: Spacing.xs },
  todayAmount: { fontSize: FontSize['2xl'], fontWeight: FontWeight.extrabold },
  todayLabel: { fontSize: FontSize.sm, marginTop: 2 },

  section: { paddingHorizontal: Spacing.base, marginBottom: Spacing.lg },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  sectionHeader: { fontSize: FontSize.lg, fontWeight: FontWeight.bold },
  seeAll: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold },

  budgetChip: {
    width: 140, borderRadius: Radii.card, borderWidth: 1,
    padding: Spacing.md, marginRight: Spacing.sm,
  },
  budgetChipIcon: { width: 32, height: 32, borderRadius: Radii.sm, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xs },
  budgetChipName: { fontSize: FontSize.sm, fontWeight: FontWeight.medium, marginBottom: Spacing.xs },
  budgetBar: { height: 6, borderRadius: Radii.full, overflow: 'hidden', marginBottom: Spacing.xs },
  budgetBarFill: { height: '100%', borderRadius: Radii.full },
  budgetChipPct: { fontSize: FontSize.xs, fontWeight: FontWeight.semibold },

  walletCard: {
    width: 140, borderRadius: Radii.card, borderWidth: 1,
    padding: Spacing.md, marginRight: Spacing.sm,
  },
  walletCardIcon: { width: 40, height: 40, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.sm },
  walletCardName: { fontSize: FontSize.sm, marginBottom: Spacing.xs },
  walletCardBalance: { fontSize: FontSize.md, fontWeight: FontWeight.bold },

  emptyState: {
    alignItems: 'center', padding: Spacing['2xl'], borderRadius: Radii.card,
    gap: Spacing.sm,
  },
  emptyTitle: { fontSize: FontSize.md, fontWeight: FontWeight.semibold },
  emptySubtitle: { fontSize: FontSize.sm, textAlign: 'center' },

  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 60, height: 60, borderRadius: 30,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#2563EB', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
});
