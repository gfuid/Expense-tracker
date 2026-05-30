import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  Alert, StatusBar, SectionList, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '../../src/theme';
import { Spacing, FontSize, FontWeight, Radii } from '../../src/theme/tokens';
import { TransactionRow } from '../../src/components/ui/TransactionRow';
import { useExpenses } from '../../src/hooks/useDatabase';
import { useCategoryStore, useWalletStore, useSettingsStore } from '../../src/stores';
import { formatCurrency, formatDate, groupByDate } from '../../src/utils/helpers';

export default function ExpensesScreen() {
  const { colors, isDark } = useTheme();
  const { transactions, deleteExpense, addExpense } = useExpenses();
  const { categories } = useCategoryStore();
  const { wallets } = useWalletStore();
  const { baseCurrency } = useSettingsStore();

  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | 'expense' | 'income'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedWallet, setSelectedWallet] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [showFilters, setShowFilters] = useState(false);

  const getCategoryById = (id: string) => categories.find(c => c.id === id);

  const handleDelete = (id: string) => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to permanently delete this transaction? This will restore the wallet balance.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteExpense(id) },
      ]
    );
  };

  const handleDuplicate = async (id: string) => {
    const txn = transactions.find(t => t.id === id);
    if (!txn) return;
    try {
      const today = new Date().toISOString().slice(0, 10);
      await addExpense({
        amount: txn.amount,
        currency: txn.currency,
        type: txn.type,
        date: today,
        categoryId: txn.categoryId,
        walletId: txn.walletId,
        notes: txn.notes ? `${txn.notes} (Copy)` : 'Duplicated transaction',
        tags: txn.tags ?? '[]',
        receiptPaths: txn.receiptPaths ?? '[]',
        isTransfer: txn.isTransfer,
        isRefundExpected: txn.isRefundExpected,
        refundStatus: txn.refundStatus ?? 'none',
        merchantName: txn.merchantName,
      });
      Alert.alert('Success', 'Transaction duplicated for today!');
    } catch {
      Alert.alert('Error', 'Failed to duplicate transaction.');
    }
  };

  const showActions = (id: string) => {
    Alert.alert(
      'Transaction Actions',
      'Choose an action for this transaction',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Duplicate for Today', onPress: () => handleDuplicate(id) },
        { text: 'Delete', style: 'destructive', onPress: () => handleDelete(id) },
      ]
    );
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      // Type filter
      if (selectedType !== 'all' && t.type !== selectedType) return false;

      // Category filter
      if (selectedCategory && t.categoryId !== selectedCategory) return false;

      // Wallet filter
      if (selectedWallet && t.walletId !== selectedWallet) return false;

      // Search query (notes or category name)
      if (search) {
        const query = search.toLowerCase();
        const cat = getCategoryById(t.categoryId);
        const catMatch = cat?.name.toLowerCase().includes(query);
        const notesMatch = t.notes?.toLowerCase().includes(query);
        const merchantMatch = t.merchantName?.toLowerCase().includes(query);
        if (!catMatch && !notesMatch && !merchantMatch) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'amount') {
        return (b.amount ?? 0) - (a.amount ?? 0);
      }
      return b.date.localeCompare(a.date);
    });
  }, [transactions, selectedType, selectedCategory, selectedWallet, search, sortBy]);

  // Section list data grouping
  const sections = useMemo(() => {
    if (sortBy === 'amount') {
      return [{ title: 'All Filtered Transactions', data: filteredTransactions }];
    }
    const groups = groupByDate(filteredTransactions);
    return Object.keys(groups).map(date => ({
      title: formatDate(date),
      data: groups[date],
    }));
  }, [filteredTransactions, sortBy]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]} edges={['top']}>
      {Platform.OS !== 'web' && <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />}

      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text.primary }]}>Transactions</Text>
        <TouchableOpacity
          style={[styles.filterToggle, { backgroundColor: colors.background.secondary }]}
          onPress={() => setShowFilters(f => !f)}
        >
          <MaterialCommunityIcons
            name={showFilters ? 'filter-variant-remove' : 'filter-variant'}
            size={22}
            color={showFilters ? colors.accent.primary : colors.text.secondary}
          />
        </TouchableOpacity>
      </View>

      {/* Search & Sort Panel */}
      <View style={styles.searchBarContainer}>
        <View style={[styles.searchBox, { backgroundColor: colors.background.secondary, borderColor: colors.border.default }]}>
          <MaterialCommunityIcons name="magnify" size={20} color={colors.text.muted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text.primary }]}
            placeholder="Search notes, categories, merchants..."
            placeholderTextColor={colors.text.muted}
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <MaterialCommunityIcons name="close-circle" size={18} color={colors.text.muted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Expandable Filter Panel */}
      {showFilters && (
        <View style={[styles.filterPanel, { backgroundColor: colors.background.secondary, borderBottomColor: colors.border.default }]}>
          {/* Type filters */}
          <View style={styles.filterSection}>
            <Text style={[styles.filterLabel, { color: colors.text.muted }]}>TYPE</Text>
            <View style={styles.chipRow}>
              {(['all', 'expense', 'income'] as const).map(type => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.chip,
                    selectedType === type
                      ? { backgroundColor: colors.accent.primary }
                      : { backgroundColor: colors.background.tertiary }
                  ]}
                  onPress={() => setSelectedType(type)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selectedType === type ? '#fff' : colors.text.secondary }
                    ]}
                  >
                    {type.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Sort filters */}
          <View style={styles.filterSection}>
            <Text style={[styles.filterLabel, { color: colors.text.muted }]}>SORT BY</Text>
            <View style={styles.chipRow}>
              {(['date', 'amount'] as const).map(sort => (
                <TouchableOpacity
                  key={sort}
                  style={[
                    styles.chip,
                    sortBy === sort
                      ? { backgroundColor: colors.accent.primary }
                      : { backgroundColor: colors.background.tertiary }
                  ]}
                  onPress={() => setSortBy(sort)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: sortBy === sort ? '#fff' : colors.text.secondary }
                    ]}
                  >
                    {sort.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Wallet Filters */}
          <View style={styles.filterSection}>
            <Text style={[styles.filterLabel, { color: colors.text.muted }]}>WALLET</Text>
            <View style={styles.chipRow}>
              <TouchableOpacity
                style={[
                  styles.chip,
                  selectedWallet === null
                    ? { backgroundColor: colors.accent.primary }
                    : { backgroundColor: colors.background.tertiary }
                ]}
                onPress={() => setSelectedWallet(null)}
              >
                <Text style={[styles.chipText, { color: selectedWallet === null ? '#fff' : colors.text.secondary }]}>
                  ALL WALLETS
                </Text>
              </TouchableOpacity>
              {wallets.map(w => (
                <TouchableOpacity
                  key={w.id}
                  style={[
                    styles.chip,
                    selectedWallet === w.id
                      ? { backgroundColor: w.color }
                      : { backgroundColor: colors.background.tertiary }
                  ]}
                  onPress={() => setSelectedWallet(w.id)}
                >
                  <Text style={[styles.chipText, { color: selectedWallet === w.id ? '#fff' : colors.text.secondary }]}>
                    {w.name.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      )}

      {/* Transactions List */}
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={sortBy === 'date'}
        contentContainerStyle={styles.listContainer}
        renderSectionHeader={({ section: { title } }) => (
          <View style={[styles.sectionHeader, { backgroundColor: colors.background.primary }]}>
            <Text style={[styles.sectionTitle, { color: colors.text.secondary }]}>{title}</Text>
          </View>
        )}
        renderItem={({ item }) => {
          const cat = getCategoryById(item.categoryId);
          return (
            <TransactionRow
              transaction={item}
              categoryName={cat?.name}
              categoryIcon={cat?.icon}
              categoryColor={cat?.color}
              onPress={() => router.push(`/expense/${item.id}`)}
              onLongPress={() => showActions(item.id)}
            />
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="filter-remove" size={48} color={colors.text.muted} />
            <Text style={[styles.emptyTitle, { color: colors.text.primary }]}>No matching transactions</Text>
            <Text style={[styles.emptySubtitle, { color: colors.text.muted }]}>Try adjustments to your search or filters</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.md,
  },
  title: { fontSize: FontSize.xl, fontWeight: FontWeight.bold },
  filterToggle: {
    width: 40, height: 40, borderRadius: Radii.md,
    alignItems: 'center', justifyContent: 'center',
  },
  searchBarContainer: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.md,
  },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1,
    borderRadius: Radii.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  searchInput: { flex: 1, fontSize: FontSize.body, padding: 0 },
  filterPanel: {
    paddingHorizontal: Spacing.base, paddingBottom: Spacing.base,
    borderBottomWidth: StyleSheet.hairlineWidth, gap: Spacing.md,
  },
  filterSection: { gap: Spacing.xs },
  filterLabel: { fontSize: FontSize.xs, fontWeight: FontWeight.semibold, letterSpacing: 1 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  chip: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
  },
  chipText: { fontSize: FontSize.xs, fontWeight: FontWeight.semibold },
  listContainer: { paddingBottom: 100 },
  sectionHeader: {
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.xs,
    justifyContent: 'center',
  },
  sectionTitle: { fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  emptyState: {
    alignItems: 'center', padding: Spacing['2xl'], marginTop: Spacing['2xl'],
    gap: Spacing.sm,
  },
  emptyTitle: { fontSize: FontSize.md, fontWeight: FontWeight.semibold },
  emptySubtitle: { fontSize: FontSize.sm, textAlign: 'center' },
});
