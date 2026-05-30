import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Modal,
  ScrollView, TextInput, FlatList, Alert, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useTheme } from '../theme';
import { Radii, Spacing, FontSize, FontWeight } from '../theme/tokens';
import { useWalletStore, useCategoryStore } from '../stores';
import { useExpenses } from '../hooks/useDatabase';
import { evaluateExpression } from '../utils/helpers';
import { autoCategorise as autocat } from '../utils/categories';
import { format } from 'date-fns';

// ─── constants ────────────────────────────────────────────────────────────────
// 4-column layout: 7 8 9 ⌫ / 4 5 6 . / 1 2 3 0
const KEYPAD_KEYS = ['7', '8', '9', '⌫', '4', '5', '6', '.', '1', '2', '3', '0'];

const showAlert = (title: string, message: string) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

// ─── types ────────────────────────────────────────────────────────────────────
interface AddExpenseModalProps {
  visible: boolean;
  onClose: () => void;
  initialType?: 'expense' | 'income';
}

// ─── component ────────────────────────────────────────────────────────────────
export function AddExpenseModal({
  visible,
  onClose,
  initialType = 'expense',
}: AddExpenseModalProps) {
  const { colors } = useTheme();

  // On web, insets are always 0 (no notch). On native, get real insets.
  // IMPORTANT: Do NOT use SafeAreaView inside Modal — it breaks web (portal conflict).
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'web' ? 0 : insets.top;
  const bottomPad = Platform.OS === 'web' ? Spacing.lg : (insets.bottom > 0 ? insets.bottom : Spacing.lg);

  const { wallets } = useWalletStore();
  const { categories } = useCategoryStore();
  const { addExpense } = useExpenses();

  const [type, setType] = useState<'expense' | 'income'>(initialType);
  const [expression, setExpression] = useState('0');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedWallet, setSelectedWallet] = useState(wallets[0]?.id ?? '');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [loading, setLoading] = useState(false);
  const [showCategories, setShowCategories] = useState(false);

  const filteredCats = categories.filter((c) => c.type === type);
  const resolvedAmount = evaluateExpression(expression) ?? 0;
  const selectedCat = filteredCats.find((c) => c.id === selectedCategory);
  const amountColor = type === 'expense' ? colors.accent.danger : colors.accent.success;
  const canSave = wallets.length > 0 && resolvedAmount > 0;

  // ── keypad ──────────────────────────────────────────────────────────────────
  const handleKey = useCallback((key: string) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setExpression((prev) => {
      if (key === '⌫') return prev.length <= 1 ? '0' : prev.slice(0, -1);
      if (key === '.' && prev.includes('.')) return prev;
      if (prev === '0' && key !== '.') return key;
      if (prev.length >= 12) return prev;
      return prev + key;
    });
  }, []);

  const handleClear = useCallback(() => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    setExpression('0');
  }, []);

  // ── notes ───────────────────────────────────────────────────────────────────
  const handleNotesChange = (text: string) => {
    setNotes(text);
    if (!selectedCategory) {
      const suggested = autocat(text, filteredCats);
      if (suggested) setSelectedCategory(suggested);
    }
  };

  // ── save ────────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (resolvedAmount <= 0) {
      showAlert('Invalid Amount', 'Please enter a valid amount greater than zero.');
      return;
    }
    if (!selectedCategory) {
      showAlert('Category Required', 'Please select a category.');
      return;
    }
    if (!selectedWallet) {
      showAlert('Wallet Required', 'Please select a wallet.');
      return;
    }
    setLoading(true);
    try {
      await addExpense({
        amount: resolvedAmount,
        currency: 'INR',
        type,
        date,
        categoryId: selectedCategory,
        walletId: selectedWallet,
        notes: notes || undefined,
        tags: '[]',
        receiptPaths: '[]',
        isTransfer: false,
        isRefundExpected: false,
        refundStatus: 'none',
      });
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      handleClose();
    } catch (e) {
      console.error('Save expense error:', e);
      showAlert('Error', 'Failed to save. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── close / reset ────────────────────────────────────────────────────────────
  const handleClose = () => {
    setExpression('0');
    setSelectedCategory('');
    setNotes('');
    setDate(format(new Date(), 'yyyy-MM-dd'));
    setType(initialType);
    onClose();
  };

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      {/*
       * ⚠️  Do NOT use <SafeAreaView> here.
       * SafeAreaView inside Modal conflicts with React Native Web's portal
       * rendering and causes an infinite "removeChild" crash loop on web.
       * Instead, apply paddingTop/paddingBottom manually via useSafeAreaInsets.
       */}
      <View
        style={[
          styles.container,
          { backgroundColor: colors.background.primary, paddingTop: topPad },
        ]}
      >
        {/* ── Header ── */}
        <View style={[styles.header, { borderBottomColor: colors.border.default }]}>
          <TouchableOpacity
            onPress={handleClose}
            style={styles.headerSideBtn}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <MaterialCommunityIcons name="close" size={22} color={colors.text.secondary} />
          </TouchableOpacity>

          <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
            Add Transaction
          </Text>

          <TouchableOpacity
            onPress={handleClear}
            style={styles.headerSideBtn}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={[styles.clearBtnText, { color: colors.accent.danger }]}>Clear</Text>
          </TouchableOpacity>
        </View>

        {/* ── Type Toggle ── */}
        <View style={[styles.typeRow, { backgroundColor: colors.background.tertiary }]}>
          {(['expense', 'income'] as const).map((t) => (
            <TouchableOpacity
              key={t}
              style={[
                styles.typeBtn,
                type === t && {
                  backgroundColor:
                    t === 'expense' ? colors.accent.danger : colors.accent.success,
                },
              ]}
              onPress={() => { setType(t); setSelectedCategory(''); }}
            >
              <Text style={[styles.typeBtnText, { color: type === t ? '#fff' : colors.text.secondary }]}>
                {t === 'expense' ? 'Expense' : 'Income'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Amount Display ── */}
        <View style={[styles.amountRow, { borderBottomColor: colors.border.default }]}>
          <Text style={[styles.currencySymbol, { color: amountColor }]}>₹</Text>
          <Text
            style={[styles.amountText, { color: amountColor }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.4}
          >
            {expression}
          </Text>
        </View>

        {expression !== String(resolvedAmount) && resolvedAmount > 0 && (
          <Text style={[styles.resolvedText, { color: colors.text.muted }]}>
            = ₹{resolvedAmount.toFixed(2)}
          </Text>
        )}

        {/* ── Scrollable Form Fields ── */}
        <ScrollView
          style={styles.formScroll}
          contentContainerStyle={styles.formScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Category */}
          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.text.muted }]}>CATEGORY</Text>
            <TouchableOpacity
              style={[
                styles.selector,
                {
                  backgroundColor: colors.background.secondary,
                  borderColor: selectedCat ? selectedCat.color : colors.border.default,
                },
              ]}
              onPress={() => setShowCategories(true)}
              activeOpacity={0.7}
            >
              {selectedCat ? (
                <View style={styles.selectorInner}>
                  <View style={[styles.catIconSmall, { backgroundColor: `${selectedCat.color}25` }]}>
                    <MaterialCommunityIcons name={selectedCat.icon as any} size={18} color={selectedCat.color} />
                  </View>
                  <Text style={[styles.selectorText, { color: colors.text.primary }]}>
                    {selectedCat.name}
                  </Text>
                </View>
              ) : (
                <Text style={[styles.selectorPlaceholder, { color: colors.text.muted }]}>
                  Select category
                </Text>
              )}
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.text.muted} />
            </TouchableOpacity>
          </View>

          {/* Note */}
          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.text.muted }]}>NOTE</Text>
            <TextInput
              style={[styles.textInput, {
                backgroundColor: colors.background.secondary,
                borderColor: colors.border.default,
                color: colors.text.primary,
              }]}
              placeholder="Add a note..."
              placeholderTextColor={colors.text.muted}
              value={notes}
              onChangeText={handleNotesChange}
              returnKeyType="done"
            />
          </View>

          {/* Wallet */}
          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.text.muted }]}>WALLET</Text>
            {wallets.length === 0 ? (
              <TouchableOpacity
                style={[styles.emptyWalletBtn, {
                  backgroundColor: colors.background.secondary,
                  borderColor: colors.accent.warning,
                }]}
                onPress={() => { handleClose(); router.push('/(tabs)/wallets'); }}
              >
                <MaterialCommunityIcons name="wallet-plus-outline" size={20} color={colors.accent.primary} />
                <Text style={[styles.emptyWalletText, { color: colors.accent.primary }]}>
                  No wallets yet — tap to add one
                </Text>
              </TouchableOpacity>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {wallets.map((w) => (
                  <TouchableOpacity
                    key={w.id}
                    style={[styles.walletChip, {
                      borderColor: selectedWallet === w.id ? w.color : colors.border.default,
                      backgroundColor: selectedWallet === w.id ? `${w.color}20` : colors.background.secondary,
                    }]}
                    onPress={() => setSelectedWallet(w.id)}
                  >
                    <MaterialCommunityIcons name={w.icon as any} size={16} color={w.color} />
                    <Text style={[styles.walletChipText, {
                      color: selectedWallet === w.id ? w.color : colors.text.secondary,
                    }]}>
                      {w.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Date */}
          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.text.muted }]}>DATE</Text>
            <TextInput
              style={[styles.textInput, {
                backgroundColor: colors.background.secondary,
                borderColor: colors.border.default,
                color: colors.text.primary,
              }]}
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.text.muted}
              returnKeyType="done"
            />
          </View>
        </ScrollView>

        {/* ── Keypad (pinned at bottom) ── */}
        <View style={[styles.keypadContainer, {
          backgroundColor: colors.background.secondary,
          borderTopColor: colors.border.default,
          paddingBottom: bottomPad,
        }]}>
          <View style={styles.keypadGrid}>
            {KEYPAD_KEYS.map((key) => {
              const isBackspace = key === '⌫';
              return (
                <TouchableOpacity
                  key={key}
                  style={[styles.keyBtn, {
                    backgroundColor: isBackspace
                      ? `${colors.accent.danger}18`
                      : colors.background.tertiary,
                  }]}
                  onPress={() => handleKey(key)}
                  activeOpacity={0.55}
                >
                  {isBackspace ? (
                    <MaterialCommunityIcons name="backspace-outline" size={22} color={colors.accent.danger} />
                  ) : (
                    <Text style={[styles.keyBtnText, { color: colors.text.primary }]}>{key}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, {
              backgroundColor: canSave ? amountColor : colors.background.tertiary,
            }]}
            onPress={
              wallets.length === 0
                ? () => { handleClose(); router.push('/(tabs)/wallets'); }
                : handleSave
            }
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={[styles.saveBtnText, { color: canSave ? '#fff' : colors.text.muted }]}>
              {wallets.length === 0
                ? '+ Add a Wallet First'
                : loading
                ? 'Saving...'
                : `Save ${type === 'expense' ? 'Expense' : 'Income'}`}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Category Picker Sheet ── */}
      <Modal
        visible={showCategories}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setShowCategories(false)}
      >
        {/* Same rule: no SafeAreaView inside Modal on web */}
        <View style={[styles.container, {
          backgroundColor: colors.background.primary,
          paddingTop: topPad,
        }]}>
          <View style={[styles.header, { borderBottomColor: colors.border.default }]}>
            <View style={styles.headerSideBtn} />
            <Text style={[styles.headerTitle, { color: colors.text.primary }]}>Category</Text>
            <TouchableOpacity
              onPress={() => setShowCategories(false)}
              style={styles.headerSideBtn}
            >
              <Text style={[styles.clearBtnText, { color: colors.accent.primary }]}>Done</Text>
            </TouchableOpacity>
          </View>

          {filteredCats.length === 0 ? (
            <View style={styles.emptyCats}>
              <MaterialCommunityIcons name="tag-off-outline" size={48} color={colors.text.muted} />
              <Text style={[styles.emptyCatsText, { color: colors.text.muted }]}>
                No categories for {type}
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredCats}
              keyExtractor={(c) => c.id}
              numColumns={4}
              contentContainerStyle={styles.catGrid}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.catItem}
                  onPress={() => { setSelectedCategory(item.id); setShowCategories(false); }}
                >
                  <View style={[styles.catIconLarge, {
                    backgroundColor: `${item.color}25`,
                    borderWidth: selectedCategory === item.id ? 2.5 : 0,
                    borderColor: item.color,
                  }]}>
                    <MaterialCommunityIcons name={item.icon as any} size={28} color={item.color} />
                  </View>
                  <Text style={[styles.catItemName, { color: colors.text.secondary }]} numberOfLines={2}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      </Modal>
    </Modal>
  );
}

// ─── styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerSideBtn: { minWidth: 52, alignItems: 'center', paddingVertical: Spacing.xs },
  headerTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold },
  clearBtnText: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold },

  typeRow: {
    flexDirection: 'row',
    marginHorizontal: Spacing.base,
    marginVertical: Spacing.sm,
    borderRadius: Radii.md,
    padding: 4,
  },
  typeBtn: { flex: 1, paddingVertical: Spacing.sm, borderRadius: Radii.sm, alignItems: 'center' },
  typeBtnText: { fontSize: FontSize.body, fontWeight: FontWeight.semibold },

  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  currencySymbol: { fontSize: FontSize['2xl'], fontWeight: FontWeight.bold, marginRight: Spacing.xs },
  amountText: { flex: 1, fontSize: FontSize['4xl'], fontWeight: FontWeight.extrabold },
  resolvedText: { textAlign: 'center', fontSize: FontSize.sm, paddingVertical: 4 },

  formScroll: { flex: 1 },
  formScrollContent: { paddingBottom: Spacing.xl },
  field: { paddingHorizontal: Spacing.base, marginTop: Spacing.md },
  fieldLabel: { fontSize: FontSize.xs, fontWeight: FontWeight.semibold, letterSpacing: 1, marginBottom: Spacing.xs },

  selector: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: Spacing.md, borderRadius: Radii.md, borderWidth: 1.5,
  },
  selectorInner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  selectorText: { fontSize: FontSize.body },
  selectorPlaceholder: { fontSize: FontSize.body },
  catIconSmall: { width: 32, height: 32, borderRadius: Radii.sm, alignItems: 'center', justifyContent: 'center' },

  textInput: { padding: Spacing.md, borderRadius: Radii.md, borderWidth: 1, fontSize: FontSize.body },

  walletChip: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderRadius: Radii.full, borderWidth: 1.5, marginRight: Spacing.sm,
  },
  walletChipText: { fontSize: FontSize.sm, fontWeight: FontWeight.medium },

  emptyWalletBtn: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    padding: Spacing.md, borderRadius: Radii.md, borderWidth: 1.5, borderStyle: 'dashed',
  },
  emptyWalletText: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold },

  keypadContainer: { borderTopWidth: 1, paddingHorizontal: Spacing.sm, paddingTop: Spacing.sm },
  keypadGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: Spacing.sm },
  keyBtn: {
    width: '25%', paddingVertical: 14,
    alignItems: 'center', justifyContent: 'center',
    borderRadius: Radii.md, margin: 3,
  },
  keyBtnText: { fontSize: FontSize.xl, fontWeight: FontWeight.semibold },

  saveBtn: {
    width: '100%', paddingVertical: Spacing.md, borderRadius: Radii.md,
    alignItems: 'center', justifyContent: 'center', marginTop: 2,
  },
  saveBtnText: { fontSize: FontSize.body, fontWeight: FontWeight.bold },

  catGrid: { padding: Spacing.base },
  catItem: { flex: 1, alignItems: 'center', padding: Spacing.sm, maxWidth: '25%' },
  catIconLarge: { width: 60, height: 60, borderRadius: Radii.md, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xs },
  catItemName: { fontSize: FontSize.xs, textAlign: 'center' },
  emptyCats: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.sm },
  emptyCatsText: { fontSize: FontSize.body },
});
