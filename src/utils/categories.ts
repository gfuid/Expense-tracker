// Default categories with icons and colors
import { generateId } from '../utils/helpers';
import type { NewCategory } from '../db/schema';

export const DEFAULT_CATEGORIES: NewCategory[] = [
  // EXPENSE categories
  { id: generateId(), name: 'Food & Dining', icon: 'food', color: '#F97316', type: 'expense', sortOrder: 1, isSystem: true },
  { id: generateId(), name: 'Groceries', icon: 'cart', color: '#22C55E', type: 'expense', sortOrder: 2, isSystem: true },
  { id: generateId(), name: 'Transport', icon: 'car', color: '#3B82F6', type: 'expense', sortOrder: 3, isSystem: true },
  { id: generateId(), name: 'Shopping', icon: 'shopping', color: '#EC4899', type: 'expense', sortOrder: 4, isSystem: true },
  { id: generateId(), name: 'Health', icon: 'heart-pulse', color: '#EF4444', type: 'expense', sortOrder: 5, isSystem: true },
  { id: generateId(), name: 'Entertainment', icon: 'movie', color: '#A855F7', type: 'expense', sortOrder: 6, isSystem: true },
  { id: generateId(), name: 'Utilities', icon: 'lightning-bolt', color: '#F59E0B', type: 'expense', sortOrder: 7, isSystem: true },
  { id: generateId(), name: 'Rent', icon: 'home', color: '#6366F1', type: 'expense', sortOrder: 8, isSystem: true },
  { id: generateId(), name: 'Education', icon: 'school', color: '#0891B2', type: 'expense', sortOrder: 9, isSystem: true },
  { id: generateId(), name: 'Travel', icon: 'airplane', color: '#14B8A6', type: 'expense', sortOrder: 10, isSystem: true },
  { id: generateId(), name: 'Personal Care', icon: 'face-man', color: '#F472B6', type: 'expense', sortOrder: 11, isSystem: true },
  { id: generateId(), name: 'Subscriptions', icon: 'refresh', color: '#64748B', type: 'expense', sortOrder: 12, isSystem: true },
  { id: generateId(), name: 'Insurance', icon: 'shield', color: '#0EA5E9', type: 'expense', sortOrder: 13, isSystem: true },
  { id: generateId(), name: 'Gifts', icon: 'gift', color: '#FB7185', type: 'expense', sortOrder: 14, isSystem: true },
  { id: generateId(), name: 'Other', icon: 'dots-horizontal', color: '#94A3B8', type: 'expense', sortOrder: 15, isSystem: true },
  // INCOME categories
  { id: generateId(), name: 'Salary', icon: 'cash', color: '#10B981', type: 'income', sortOrder: 1, isSystem: true },
  { id: generateId(), name: 'Freelance', icon: 'laptop', color: '#6366F1', type: 'income', sortOrder: 2, isSystem: true },
  { id: generateId(), name: 'Investment', icon: 'trending-up', color: '#F59E0B', type: 'income', sortOrder: 3, isSystem: true },
  { id: generateId(), name: 'Business', icon: 'briefcase', color: '#3B82F6', type: 'income', sortOrder: 4, isSystem: true },
  { id: generateId(), name: 'Other Income', icon: 'plus-circle', color: '#22C55E', type: 'income', sortOrder: 5, isSystem: true },
];

export const DEFAULT_WALLET = {
  id: generateId(),
  name: 'Cash',
  type: 'cash',
  currency: 'INR',
  balance: 0,
  icon: 'cash',
  color: '#10B981',
  sortOrder: 0,
};

// Auto-categorisation rules based on keywords
export const DEFAULT_CATEGORY_RULES = [
  { keyword: 'swiggy', label: 'Food & Dining' },
  { keyword: 'zomato', label: 'Food & Dining' },
  { keyword: 'ubereats', label: 'Food & Dining' },
  { keyword: 'dunzo', label: 'Groceries' },
  { keyword: 'blinkit', label: 'Groceries' },
  { keyword: 'zepto', label: 'Groceries' },
  { keyword: 'bigbasket', label: 'Groceries' },
  { keyword: 'ola', label: 'Transport' },
  { keyword: 'uber', label: 'Transport' },
  { keyword: 'rapido', label: 'Transport' },
  { keyword: 'metro', label: 'Transport' },
  { keyword: 'amazon', label: 'Shopping' },
  { keyword: 'flipkart', label: 'Shopping' },
  { keyword: 'myntra', label: 'Shopping' },
  { keyword: 'netflix', label: 'Subscriptions' },
  { keyword: 'spotify', label: 'Subscriptions' },
  { keyword: 'hotstar', label: 'Subscriptions' },
  { keyword: 'youtube', label: 'Subscriptions' },
  { keyword: 'rent', label: 'Rent' },
  { keyword: 'electricity', label: 'Utilities' },
  { keyword: 'broadband', label: 'Utilities' },
  { keyword: 'internet', label: 'Utilities' },
  { keyword: 'hospital', label: 'Health' },
  { keyword: 'pharmacy', label: 'Health' },
  { keyword: 'doctor', label: 'Health' },
  { keyword: 'salary', label: 'Salary' },
  { keyword: 'payroll', label: 'Salary' },
];

export const autoCategorise = (notes: string, categories: { id: string; name: string }[]): string | null => {
  if (!notes) return null;
  const lower = notes.toLowerCase();
  for (const rule of DEFAULT_CATEGORY_RULES) {
    if (lower.includes(rule.keyword)) {
      const cat = categories.find(c => c.name === rule.label);
      if (cat) return cat.id;
    }
  }
  return null;
};
