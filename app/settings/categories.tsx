import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, TextInput, Alert, StatusBar, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { router } from 'expo-router';
import { useTheme } from '../../src/theme';
import { Spacing, FontSize, FontWeight, Radii } from '../../src/theme/tokens';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { useCategoryStore, useBudgetStore } from '../../src/stores';
import { generateId } from '../../src/utils/helpers';

const PRESET_COLORS = ['#EF4444', '#F97316', '#F59E0B', '#10B981', '#06B6D4', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899', '#64748B'];
const PRESET_ICONS = ['food', 'cart', 'car', 'shopping', 'heart-pulse', 'movie', 'lightning-bolt', 'home', 'school', 'airplane', 'face-man', 'gift', 'laptop', 'trending-up', 'briefcase', 'wallet', 'cash', 'credit-card', 'dots-horizontal'];

export default function CategoriesScreen() {
  const { colors, isDark } = useTheme();
  const db = useSQLiteContext();
  const { categories, addCategory, removeCategory } = useCategoryStore();
  const { budgets, addBudget, removeBudget } = useBudgetStore();

  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [modalVisible, setModalVisible] = useState(false);

  // New Category Form State
  const [name, setName] = useState('');
  const [color, setColor] = useState('#7C3AED');
  const [icon, setIcon] = useState('tag');
  const [monthlyLimit, setMonthlyLimit] = useState('');

  const filteredCats = categories.filter(c => c.type === type);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter a category name.');
      return;
    }

    const catId = generateId();
    const now = new Date().toISOString();
    const budgetAmount = parseFloat(monthlyLimit) || 0;

    try {
      // Save category in DB
      await db.runAsync(
        'INSERT INTO categories (id, name, parent_id, icon, color, budget_monthly, type, sort_order, is_system, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [catId, name, null, icon, color, budgetAmount > 0 ? budgetAmount : null, type, categories.length, 0, now]
      );

      addCategory({
        id: catId,
        name,
        parentId: null,
        icon,
        color,
        budgetMonthly: budgetAmount > 0 ? budgetAmount : null,
        type,
        sortOrder: categories.length,
        isSystem: false,
        createdAt: now,
      });

      // If budget limit is configured, save in budgets table
      if (budgetAmount > 0) {
        const budgetId = generateId();
        const today = now.slice(0, 10);
        await db.runAsync(
          'INSERT INTO budgets (id, category_id, wallet_id, amount, period, rollover, start_date, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [budgetId, catId, null, budgetAmount, 'monthly', 0, today, 1, now]
        );
        addBudget({
          id: budgetId,
          categoryId: catId,
          walletId: null,
          amount: budgetAmount,
          period: 'monthly',
          rollover: false,
          startDate: today,
          isActive: true,
          createdAt: now,
        });
      }

      setName('');
      setMonthlyLimit('');
      setModalVisible(false);
      Alert.alert('Success', 'Category created!');
    } catch {
      Alert.alert('Error', 'Failed to create category.');
    }
  };

  const handleDelete = (catId: string, isSystem: boolean | null) => {
    if (isSystem) {
      Alert.alert('System Category', 'System categories cannot be deleted.');
      return;
    }

    Alert.alert(
      'Delete Category',
      'Are you sure you want to delete this category? Linked transactions will show as uncategorized.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // Delete category
              await db.runAsync('DELETE FROM categories WHERE id = ?', [catId]);
              removeCategory(catId);

              // Delete linked budgets
              const linkedBudget = budgets.find(b => b.categoryId === catId);
              if (linkedBudget) {
                await db.runAsync('DELETE FROM budgets WHERE id = ?', [linkedBudget.id]);
                removeBudget(linkedBudget.id);
              }
            } catch {
              Alert.alert('Error', 'Failed to delete category.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]} edges={['top']}>
      {Platform.OS !== 'web' && <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />}

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text.primary }]}>Categories</Text>
        <TouchableOpacity onPress={() => setModalVisible(true)} style={styles.backBtn}>
          <MaterialCommunityIcons name="plus" size={24} color={colors.accent.primary} />
        </TouchableOpacity>
      </View>

      {/* Type Toggle */}
      <View style={[styles.toggleContainer, { backgroundColor: colors.background.secondary }]}>
        {(['expense', 'income'] as const).map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.toggleBtn, type === t && { backgroundColor: colors.accent.primary }]}
            onPress={() => setType(t)}
          >
            <Text style={[styles.toggleBtnText, { color: type === t ? '#fff' : colors.text.secondary }]}>
              {t.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.listContainer} showsVerticalScrollIndicator={false}>
        {filteredCats.map(cat => (
          <Card key={cat.id} style={styles.catCard} padding={Spacing.md}>
            <View style={styles.catCardLeft}>
              <View style={[styles.catIconWrapper, { backgroundColor: `${cat.color}20` }]}>
                <MaterialCommunityIcons name={(cat.icon as any) ?? 'tag'} size={20} color={cat.color} />
              </View>
              <View>
                <Text style={[styles.catName, { color: colors.text.primary }]}>{cat.name}</Text>
                {cat.budgetMonthly && (
                  <Text style={[styles.catBudget, { color: colors.text.muted }]}>
                    Budget: limit of {cat.budgetMonthly} / month
                  </Text>
                )}
              </View>
            </View>
            <TouchableOpacity onPress={() => handleDelete(cat.id, cat.isSystem)}>
              <MaterialCommunityIcons name="trash-can-outline" size={20} color={cat.isSystem ? colors.text.muted : colors.accent.danger} />
            </TouchableOpacity>
          </Card>
        ))}
      </ScrollView>

      {/* Create Category Modal */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setModalVisible(false)}>
        <View style={[styles.modalContainer, { backgroundColor: colors.background.primary }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border.default }]}>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Text style={[styles.cancelText, { color: colors.text.secondary }]}>Cancel</Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.text.primary }]}>New Category</Text>
            <TouchableOpacity onPress={handleCreate}>
              <Text style={[styles.saveText, { color: colors.accent.primary }]}>Create</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
            <Text style={[styles.label, { color: colors.text.muted }]}>CATEGORY NAME</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background.secondary, borderColor: colors.border.default, color: colors.text.primary }]}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Health, Subscriptions"
              placeholderTextColor={colors.text.muted}
            />

            {type === 'expense' && (
              <>
                <Text style={[styles.label, { color: colors.text.muted }]}>MONTHLY BUDGET LIMIT (OPTIONAL)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background.secondary, borderColor: colors.border.default, color: colors.text.primary }]}
                  value={monthlyLimit}
                  onChangeText={setMonthlyLimit}
                  keyboardType="numeric"
                  placeholder="0.00"
                  placeholderTextColor={colors.text.muted}
                />
              </>
            )}

            <Text style={[styles.label, { color: colors.text.muted }]}>SELECT COLOR</Text>
            <View style={styles.paletteRow}>
              {PRESET_COLORS.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[
                    styles.colorBox,
                    { backgroundColor: c },
                    color === c && { borderWidth: 3, borderColor: colors.text.primary }
                  ]}
                  onPress={() => setColor(c)}
                />
              ))}
            </View>

            <Text style={[styles.label, { color: colors.text.muted }]}>SELECT ICON</Text>
            <View style={styles.iconPalette}>
              {PRESET_ICONS.map(i => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.iconBox,
                    { backgroundColor: colors.background.secondary },
                    icon === i && { borderWidth: 2, borderColor: colors.accent.primary }
                  ]}
                  onPress={() => setIcon(i)}
                >
                  <MaterialCommunityIcons name={i as any} size={22} color={color} />
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.md,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold },
  toggleContainer: {
    flexDirection: 'row', marginHorizontal: Spacing.base, marginVertical: Spacing.xs,
    borderRadius: Radii.md, padding: 4,
  },
  toggleBtn: { flex: 1, paddingVertical: Spacing.sm, borderRadius: Radii.sm, alignItems: 'center' },
  toggleBtnText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  listContainer: { padding: Spacing.base, gap: Spacing.md, paddingBottom: 100 },
  catCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catCardLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  catIconWrapper: { width: 40, height: 40, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center' },
  catName: { fontSize: FontSize.body, fontWeight: FontWeight.semibold },
  catBudget: { fontSize: FontSize.xs, marginTop: 2 },

  modalContainer: { flex: 1 },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cancelText: { fontSize: FontSize.body },
  saveText: { fontSize: FontSize.body, fontWeight: FontWeight.bold },
  modalTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold },
  form: { padding: Spacing.base },
  label: { fontSize: FontSize.xs, fontWeight: FontWeight.semibold, letterSpacing: 1, marginTop: Spacing.base, marginBottom: Spacing.xs },
  input: {
    padding: Spacing.md, borderRadius: Radii.md, borderWidth: 1,
    fontSize: FontSize.body,
  },
  paletteRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginVertical: Spacing.xs },
  colorBox: { width: 36, height: 36, borderRadius: 18 },
  iconPalette: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginVertical: Spacing.xs, paddingBottom: Spacing['2xl'] },
  iconBox: { width: 44, height: 44, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center' },
});
