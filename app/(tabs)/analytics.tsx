import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, StatusBar, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { useTheme } from '../../src/theme';
import { Spacing, FontSize, FontWeight, Radii } from '../../src/theme/tokens';
import { Card } from '../../src/components/ui/Card';
import { useExpenseStore, useCategoryStore, useSettingsStore } from '../../src/stores';
import { formatCurrency, getLast30Days } from '../../src/utils/helpers';

const { width } = Dimensions.get('window');

export default function AnalyticsScreen() {
  const { colors, isDark } = useTheme();
  const { transactions } = useExpenseStore();
  const { categories } = useCategoryStore();
  const { baseCurrency } = useSettingsStore();

  const [timeframe, setTimeframe] = useState<'30d' | 'all'>('30d');

  const filteredTxns = useMemo(() => {
    if (timeframe === 'all') return transactions.filter(t => t.type === 'expense');
    // Filter last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const dateStr = thirtyDaysAgo.toISOString().slice(0, 10);
    return transactions.filter(t => t.type === 'expense' && t.date >= dateStr);
  }, [transactions, timeframe]);

  const totalSpent = useMemo(() => {
    return filteredTxns.reduce((sum, t) => sum + (t.amount ?? 0), 0);
  }, [filteredTxns]);

  // Category breakdown data
  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    filteredTxns.forEach(t => {
      map[t.categoryId] = (map[t.categoryId] || 0) + (t.amount ?? 0);
    });

    return Object.keys(map).map(id => {
      const cat = categories.find(c => c.id === id);
      return {
        id,
        name: cat?.name ?? 'Other',
        color: cat?.color ?? '#64748B',
        amount: map[id],
        percentage: totalSpent > 0 ? map[id] / totalSpent : 0,
      };
    }).sort((a, b) => b.amount - a.amount);
  }, [filteredTxns, categories, totalSpent]);

  // Top Merchants
  const topMerchants = useMemo(() => {
    const map: Record<string, number> = {};
    filteredTxns.forEach(t => {
      const merchant = t.merchantName || t.notes || 'Other';
      map[merchant] = (map[merchant] || 0) + (t.amount ?? 0);
    });

    return Object.keys(map).map(name => ({
      name,
      amount: map[name],
    })).sort((a, b) => b.amount - a.amount).slice(0, 5);
  }, [filteredTxns]);

  // SVG Donut Path calculations
  const donutPaths = useMemo(() => {
    const size = 150;
    const radius = 55;
    const strokeWidth = 16;
    const center = size / 2;
    const circumference = 2 * Math.PI * radius;

    let accumulatedAngle = 0;

    return categoryBreakdown.map(item => {
      const angle = item.percentage * 360;
      const strokeDashoffset = circumference - (item.percentage * circumference);
      const rotation = accumulatedAngle - 90; // Start at 12 o'clock
      accumulatedAngle += angle;

      return {
        ...item,
        circumference,
        strokeDashoffset,
        rotation,
        radius,
        strokeWidth,
        center,
      };
    });
  }, [categoryBreakdown]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]} edges={['top']}>
      {Platform.OS !== 'web' && <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />}

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text.primary }]}>Analytics</Text>
        </View>

        {/* Timeframe Chips */}
        <View style={styles.timeframeRow}>
          {[
            { key: '30d' as const, label: 'LAST 30 DAYS' },
            { key: 'all' as const, label: 'ALL TIME' },
          ].map(opt => (
            <TouchableOpacity
              key={opt.key}
              style={[
                styles.timeframeBtn,
                timeframe === opt.key
                  ? { backgroundColor: colors.accent.primary }
                  : { backgroundColor: colors.background.secondary }
              ]}
              onPress={() => setTimeframe(opt.key)}
            >
              <Text style={[styles.timeframeText, { color: timeframe === opt.key ? '#fff' : colors.text.secondary }]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Global summary card */}
        <Card style={styles.summaryCard} padding={Spacing.lg}>
          <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>Total Expenses</Text>
          <Text style={[styles.summaryVal, { color: colors.text.negative }]}>
            {formatCurrency(totalSpent, baseCurrency)}
          </Text>
          <Text style={[styles.summarySub, { color: colors.text.muted }]}>
            Across {filteredTxns.length} transaction{filteredTxns.length !== 1 ? 's' : ''}
          </Text>
        </Card>

        {/* Category Breakdown Donut */}
        {categoryBreakdown.length > 0 ? (
          <Card style={styles.chartCard} padding={Spacing.lg}>
            <Text style={[styles.cardTitle, { color: colors.text.primary }]}>Category Breakdown</Text>
            <View style={styles.donutContainer}>
              <View style={styles.donutWrapper}>
                <Svg width={150} height={150}>
                  {donutPaths.map((path, idx) => (
                    <Circle
                      key={idx}
                      cx={path.center}
                      cy={path.center}
                      r={path.radius}
                      stroke={path.color}
                      strokeWidth={path.strokeWidth}
                      fill="transparent"
                      strokeDasharray={path.circumference}
                      strokeDashoffset={path.strokeDashoffset}
                      transform={`rotate(${path.rotation}, ${path.center}, ${path.center})`}
                    />
                  ))}
                  {/* Outer overlay for center cut-out */}
                  <Circle
                    cx={75}
                    cy={75}
                    r={45}
                    fill={colors.background.card}
                  />
                </Svg>
                <View style={styles.donutCenter}>
                  <Text style={[styles.donutCenterLabel, { color: colors.text.muted }]}>Total</Text>
                  <Text style={[styles.donutCenterVal, { color: colors.text.primary }]} numberOfLines={1}>
                    {formatCurrency(totalSpent, baseCurrency)}
                  </Text>
                </View>
              </View>

              {/* Legend */}
              <View style={styles.legend}>
                {categoryBreakdown.slice(0, 5).map(item => (
                  <View key={item.id} style={styles.legendItem}>
                    <View style={[styles.legendIndicator, { backgroundColor: item.color }]} />
                    <Text style={[styles.legendText, { color: colors.text.secondary }]} numberOfLines={1}>{item.name}</Text>
                    <Text style={[styles.legendAmount, { color: colors.text.primary }]}>
                      {Math.round(item.percentage * 100)}%
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </Card>
        ) : null}

        {/* Top Merchants */}
        {topMerchants.length > 0 ? (
          <Card style={styles.merchantCard} padding={Spacing.lg}>
            <Text style={[styles.cardTitle, { color: colors.text.primary }]}>Top Merchants</Text>
            <View style={styles.merchantList}>
              {topMerchants.map((m, idx) => (
                <View key={idx} style={[styles.merchantItem, idx < topMerchants.length - 1 && { borderBottomColor: colors.border.subtle }]}>
                  <View style={styles.merchantLeft}>
                    <View style={[styles.merchantRank, { backgroundColor: colors.background.tertiary }]}>
                      <Text style={[styles.merchantRankText, { color: colors.text.secondary }]}>{idx + 1}</Text>
                    </View>
                    <Text style={[styles.merchantName, { color: colors.text.primary }]} numberOfLines={1}>{m.name}</Text>
                  </View>
                  <Text style={[styles.merchantAmount, { color: colors.text.primary }]}>
                    {formatCurrency(m.amount, baseCurrency)}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        ) : null}

        {categoryBreakdown.length === 0 && (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="chart-arc" size={48} color={colors.text.muted} />
            <Text style={[styles.emptyTitle, { color: colors.text.primary }]}>No data to analyze</Text>
            <Text style={[styles.emptySubtitle, { color: colors.text.muted }]}>Enter expenses on the dashboard to view analytics</Text>
          </View>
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
  timeframeRow: { flexDirection: 'row', gap: Spacing.sm, marginVertical: Spacing.xs },
  timeframeBtn: {
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    borderRadius: Radii.full,
  },
  timeframeText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  summaryCard: { gap: Spacing.xs },
  summaryLabel: { fontSize: FontSize.sm, fontWeight: FontWeight.medium },
  summaryVal: { fontSize: FontSize['3xl'], fontWeight: FontWeight.extrabold },
  summarySub: { fontSize: FontSize.xs },
  chartCard: { gap: Spacing.md },
  cardTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold },
  donutContainer: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.lg,
  },
  donutWrapper: {
    width: 150, height: 150, alignItems: 'center', justifyContent: 'center',
  },
  donutCenter: {
    position: 'absolute', width: 90, height: 90, borderRadius: 45,
    alignItems: 'center', justifyContent: 'center',
  },
  donutCenterLabel: { fontSize: FontSize.xs },
  donutCenterVal: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, width: 80, textAlign: 'center' },
  legend: { flex: 1, gap: Spacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  legendIndicator: { width: 10, height: 10, borderRadius: 5 },
  legendText: { flex: 1, fontSize: FontSize.xs },
  legendAmount: { fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  merchantCard: { gap: Spacing.md },
  merchantList: { gap: Spacing.sm },
  merchantItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: Spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  merchantLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  merchantRank: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  merchantRankText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  merchantName: { fontSize: FontSize.body, maxWidth: width * 0.4 },
  merchantAmount: { fontSize: FontSize.body, fontWeight: FontWeight.semibold },
  emptyState: {
    alignItems: 'center', padding: Spacing['2xl'], marginTop: Spacing['2xl'],
    gap: Spacing.sm,
  },
  emptyTitle: { fontSize: FontSize.md, fontWeight: FontWeight.semibold },
  emptySubtitle: { fontSize: FontSize.sm, textAlign: 'center' },
});
