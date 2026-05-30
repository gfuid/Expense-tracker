import React, { useCallback, useEffect } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { useExpenseStore, useWalletStore, useCategoryStore, useBudgetStore, useGoalStore } from '../stores';
import { generateId, getCurrentMonthRange } from '../utils/helpers';
import { DEFAULT_CATEGORIES, DEFAULT_WALLET } from '../utils/categories';
import type { NewTransaction, Transaction } from '../db/schema';

// ─── useInitDatabase ────────────────────────────────────────────────────────
export function useInitDatabase() {
  const db = useSQLiteContext();
  const { setWallets } = useWalletStore();
  const { setCategories } = useCategoryStore();
  const { setTransactions } = useExpenseStore();
  const { setBudgets } = useBudgetStore();
  const { setGoals } = useGoalStore();

  const init = useCallback(async () => {
    try {
      // Load categories, seed defaults if empty
      const cats = await db.getAllAsync<any>('SELECT * FROM categories ORDER BY sort_order');
      if (cats.length === 0) {
        for (const cat of DEFAULT_CATEGORIES) {
          await db.runAsync(
            'INSERT OR IGNORE INTO categories (id, name, parent_id, icon, color, budget_monthly, type, sort_order, is_system) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [cat.id ?? '', cat.name, cat.parentId ?? null, cat.icon ?? 'tag', cat.color ?? '#7C3AED', cat.budgetMonthly ?? null, cat.type ?? 'expense', cat.sortOrder ?? 0, cat.isSystem ? 1 : 0]
          );
        }
        const seeded = await db.getAllAsync<any>('SELECT * FROM categories ORDER BY sort_order');
        setCategories(seeded);
      } else {
        setCategories(cats);
      }

      // Load wallets
      const walls = await db.getAllAsync<any>('SELECT * FROM wallets WHERE is_archived = 0 ORDER BY sort_order');
      setWallets(walls);

      // Load recent transactions (last 90 days)
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
      const dateStr = ninetyDaysAgo.toISOString().slice(0, 10);
      const txns = await db.getAllAsync<any>(
        'SELECT * FROM transactions WHERE date >= ? ORDER BY date DESC, created_at DESC LIMIT 500',
        [dateStr]
      );
      setTransactions(txns);

      // Load budgets
      const buds = await db.getAllAsync<any>('SELECT * FROM budgets WHERE is_active = 1');
      setBudgets(buds);

      // Load goals
      const goals = await db.getAllAsync<any>('SELECT * FROM savings_goals WHERE is_completed = 0');
      setGoals(goals);
    } catch (error) {
      console.error('DB init error:', error);
    }
  }, [db]);

  useEffect(() => { init(); }, [init]);
}

// ─── useExpenses ────────────────────────────────────────────────────────────
export function useExpenses() {
  const { transactions, addTransaction, updateTransaction, removeTransaction, setLoading } = useExpenseStore();
  const { updateBalance } = useWalletStore();
  const db = useSQLiteContext();

  const addExpense = useCallback(async (data: Omit<NewTransaction, 'id' | 'createdAt' | 'updatedAt'>) => {
    setLoading(true);
    try {
      const id = generateId();
      const now = new Date().toISOString();
      await db.runAsync(
        `INSERT INTO transactions (id, amount, currency, type, date, category_id, wallet_id, to_wallet_id, notes, tags, receipt_paths, recurring_id, project_id, is_transfer, is_refund_expected, refund_status, merchant_name, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, data.amount, data.currency ?? 'INR', data.type ?? 'expense', data.date, data.categoryId, data.walletId,
         data.toWalletId ?? null, data.notes ?? null, data.tags ?? '[]', data.receiptPaths ?? '[]',
         data.recurringId ?? null, data.projectId ?? null, data.isTransfer ? 1 : 0,
         data.isRefundExpected ? 1 : 0, data.refundStatus ?? 'none', data.merchantName ?? null, now, now]
      );
      // Update wallet balance
      const delta = data.type === 'income' ? (data.amount ?? 0) : -(data.amount ?? 0);
      await db.runAsync('UPDATE wallets SET balance = balance + ?, updated_at = ? WHERE id = ?', [delta, now, data.walletId]);
      updateBalance(data.walletId!, delta);

      const newTxn: Transaction = { id, createdAt: now, updatedAt: now, ...data } as any;
      addTransaction(newTxn);
      return id;
    } finally {
      setLoading(false);
    }
  }, [db, addTransaction, updateBalance, setLoading]);

  const deleteExpense = useCallback(async (id: string) => {
    const txn = transactions.find(t => t.id === id);
    if (!txn) return;
    await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
    // Reverse balance
    const delta = txn.type === 'income' ? -(txn.amount ?? 0) : (txn.amount ?? 0);
    const now = new Date().toISOString();
    await db.runAsync('UPDATE wallets SET balance = balance + ?, updated_at = ? WHERE id = ?', [delta, now, txn.walletId]);
    updateBalance(txn.walletId!, delta);
    removeTransaction(id);
  }, [db, transactions, removeTransaction, updateBalance]);

  return { transactions, addExpense, deleteExpense };
}

// ─── useBudgetCheck ─────────────────────────────────────────────────────────
export function useBudgetCheck() {
  const { budgets } = useBudgetStore();
  const { transactions } = useExpenseStore();
  const { start, end } = getCurrentMonthRange();

  const getBudgetStatus = useCallback((categoryId: string) => {
    const budget = budgets.find(b => b.categoryId === categoryId && b.isActive);
    if (!budget) return null;
    const spent = transactions
      .filter(t => t.categoryId === categoryId && t.type === 'expense' && t.date >= start && t.date <= end)
      .reduce((sum, t) => sum + (t.amount ?? 0), 0);
    const pct = budget.amount > 0 ? spent / budget.amount : 0;
    return { budget, spent, pct, isWarning: pct >= 0.8, isOver: pct >= 1 };
  }, [budgets, transactions, start, end]);

  return { getBudgetStatus };
}
