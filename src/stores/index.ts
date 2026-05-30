import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Transaction, Wallet, Category, Budget, SavingsGoal } from '../db/schema';

// ─── Expense Store ────────────────────────────────────────────
interface ExpenseState {
  transactions: Transaction[];
  isLoading: boolean;
  setTransactions: (txns: Transaction[]) => void;
  addTransaction: (txn: Transaction) => void;
  updateTransaction: (id: string, data: Partial<Transaction>) => void;
  removeTransaction: (id: string) => void;
  setLoading: (v: boolean) => void;
}

export const useExpenseStore = create<ExpenseState>()((set) => ({
  transactions: [],
  isLoading: false,
  setTransactions: (transactions) => set({ transactions }),
  addTransaction: (txn) =>
    set((s) => ({ transactions: [txn, ...s.transactions] })),
  updateTransaction: (id, data) =>
    set((s) => ({
      transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...data } : t)),
    })),
  removeTransaction: (id) =>
    set((s) => ({ transactions: s.transactions.filter((t) => t.id !== id) })),
  setLoading: (isLoading) => set({ isLoading }),
}));

// ─── Wallet Store ────────────────────────────────────────────
interface WalletState {
  wallets: Wallet[];
  setWallets: (wallets: Wallet[]) => void;
  addWallet: (wallet: Wallet) => void;
  updateWallet: (id: string, data: Partial<Wallet>) => void;
  removeWallet: (id: string) => void;
  updateBalance: (id: string, delta: number) => void;
}

export const useWalletStore = create<WalletState>()((set) => ({
  wallets: [],
  setWallets: (wallets) => set({ wallets }),
  addWallet: (wallet) => set((s) => ({ wallets: [...s.wallets, wallet] })),
  updateWallet: (id, data) =>
    set((s) => ({
      wallets: s.wallets.map((w) => (w.id === id ? { ...w, ...data } : w)),
    })),
  removeWallet: (id) =>
    set((s) => ({ wallets: s.wallets.filter((w) => w.id !== id) })),
  updateBalance: (id, delta) =>
    set((s) => ({
      wallets: s.wallets.map((w) =>
        w.id === id ? { ...w, balance: (w.balance ?? 0) + delta } : w
      ),
    })),
}));

// ─── Category Store ────────────────────────────────────────────
interface CategoryState {
  categories: Category[];
  setCategories: (cats: Category[]) => void;
  addCategory: (cat: Category) => void;
  updateCategory: (id: string, data: Partial<Category>) => void;
  removeCategory: (id: string) => void;
}

export const useCategoryStore = create<CategoryState>()((set) => ({
  categories: [],
  setCategories: (categories) => set({ categories }),
  addCategory: (cat) => set((s) => ({ categories: [...s.categories, cat] })),
  updateCategory: (id, data) =>
    set((s) => ({
      categories: s.categories.map((c) => (c.id === id ? { ...c, ...data } : c)),
    })),
  removeCategory: (id) =>
    set((s) => ({ categories: s.categories.filter((c) => c.id !== id) })),
}));

// ─── Budget Store ────────────────────────────────────────────
interface BudgetState {
  budgets: Budget[];
  setBudgets: (budgets: Budget[]) => void;
  addBudget: (budget: Budget) => void;
  updateBudget: (id: string, data: Partial<Budget>) => void;
  removeBudget: (id: string) => void;
}

export const useBudgetStore = create<BudgetState>()((set) => ({
  budgets: [],
  setBudgets: (budgets) => set({ budgets }),
  addBudget: (b) => set((s) => ({ budgets: [...s.budgets, b] })),
  updateBudget: (id, data) =>
    set((s) => ({
      budgets: s.budgets.map((b) => (b.id === id ? { ...b, ...data } : b)),
    })),
  removeBudget: (id) =>
    set((s) => ({ budgets: s.budgets.filter((b) => b.id !== id) })),
}));

// ─── Settings Store (persisted) ────────────────────────────────────────────
interface SettingsState {
  baseCurrency: string;
  colorScheme: 'system' | 'light' | 'dark' | 'amoled';
  userName: string;
  privacyBlurEnabled: boolean;
  notificationsEnabled: boolean;
  biometricEnabled: boolean;
  setBaseCurrency: (c: string) => void;
  setColorScheme: (s: 'system' | 'light' | 'dark' | 'amoled') => void;
  setUserName: (n: string) => void;
  setPrivacyBlur: (v: boolean) => void;
  setNotifications: (v: boolean) => void;
  setBiometric: (v: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      baseCurrency: 'INR',
      colorScheme: 'system',
      userName: '',
      privacyBlurEnabled: false,
      notificationsEnabled: true,
      biometricEnabled: false,
      setBaseCurrency: (baseCurrency) => set({ baseCurrency }),
      setColorScheme: (colorScheme) => set({ colorScheme }),
      setUserName: (userName) => set({ userName }),
      setPrivacyBlur: (privacyBlurEnabled) => set({ privacyBlurEnabled }),
      setNotifications: (notificationsEnabled) => set({ notificationsEnabled }),
      setBiometric: (biometricEnabled) => set({ biometricEnabled }),
    }),
    {
      name: 'expense-tracker-settings',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// ─── Savings Goals Store ────────────────────────────────────────────
interface GoalState {
  goals: SavingsGoal[];
  setGoals: (goals: SavingsGoal[]) => void;
  addGoal: (goal: SavingsGoal) => void;
  updateGoal: (id: string, data: Partial<SavingsGoal>) => void;
  removeGoal: (id: string) => void;
}

export const useGoalStore = create<GoalState>()((set) => ({
  goals: [],
  setGoals: (goals) => set({ goals }),
  addGoal: (g) => set((s) => ({ goals: [...s.goals, g] })),
  updateGoal: (id, data) =>
    set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, ...data } : g)) })),
  removeGoal: (id) => set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),
}));
