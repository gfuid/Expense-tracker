import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// ─────────────────────────────────────────────
// WALLETS
// ─────────────────────────────────────────────
export const wallets = sqliteTable('wallets', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type').notNull().default('cash'), // cash | bank | credit | upi | investment | other
  currency: text('currency').notNull().default('INR'),
  balance: real('balance').notNull().default(0),
  icon: text('icon').notNull().default('wallet'),
  color: text('color').notNull().default('#2563EB'),
  creditLimit: real('credit_limit'),
  billingCycleDay: integer('billing_cycle_day'),
  isArchived: integer('is_archived', { mode: 'boolean' }).default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
});

// ─────────────────────────────────────────────
// CATEGORIES
// ─────────────────────────────────────────────
export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  parentId: text('parent_id'),
  icon: text('icon').notNull().default('tag'),
  color: text('color').notNull().default('#7C3AED'),
  budgetMonthly: real('budget_monthly'),
  type: text('type').notNull().default('expense'), // expense | income | transfer
  sortOrder: integer('sort_order').notNull().default(0),
  isSystem: integer('is_system', { mode: 'boolean' }).default(false),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

// ─────────────────────────────────────────────
// TAGS
// ─────────────────────────────────────────────
export const tags = sqliteTable('tags', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  color: text('color').notNull().default('#64748B'),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

// ─────────────────────────────────────────────
// PROJECTS
// ─────────────────────────────────────────────
export const projects = sqliteTable('projects', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  client: text('client'),
  budget: real('budget'),
  startDate: text('start_date'),
  endDate: text('end_date'),
  color: text('color').notNull().default('#7C3AED'),
  description: text('description'),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

// ─────────────────────────────────────────────
// RECURRING RULES
// ─────────────────────────────────────────────
export const recurringRules = sqliteTable('recurring_rules', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  amount: real('amount').notNull(),
  categoryId: text('category_id').notNull(),
  walletId: text('wallet_id').notNull(),
  frequency: text('frequency').notNull().default('monthly'), // daily | weekly | monthly | yearly | custom
  interval: integer('interval').notNull().default(1),
  nextDue: text('next_due').notNull(),
  endDate: text('end_date'),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

// ─────────────────────────────────────────────
// TRANSACTIONS
// ─────────────────────────────────────────────
export const transactions = sqliteTable('transactions', {
  id: text('id').primaryKey(),
  amount: real('amount').notNull(),
  currency: text('currency').notNull().default('INR'),
  type: text('type').notNull().default('expense'), // expense | income | transfer
  date: text('date').notNull(),
  categoryId: text('category_id').notNull(),
  walletId: text('wallet_id').notNull(),
  toWalletId: text('to_wallet_id'), // for transfers
  notes: text('notes'),
  tags: text('tags').default('[]'), // JSON array of tag ids
  receiptPaths: text('receipt_paths').default('[]'), // JSON array of file paths
  recurringId: text('recurring_id'),
  projectId: text('project_id'),
  isTransfer: integer('is_transfer', { mode: 'boolean' }).default(false),
  isRefundExpected: integer('is_refund_expected', { mode: 'boolean' }).default(false),
  refundStatus: text('refund_status').default('none'), // none | pending | received
  merchantName: text('merchant_name'),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
}, (table) => ({
  dateIdx: index('transactions_date_idx').on(table.date),
  categoryIdx: index('transactions_category_idx').on(table.categoryId),
  walletIdx: index('transactions_wallet_idx').on(table.walletId),
}));

// ─────────────────────────────────────────────
// BUDGETS
// ─────────────────────────────────────────────
export const budgets = sqliteTable('budgets', {
  id: text('id').primaryKey(),
  categoryId: text('category_id').notNull(),
  walletId: text('wallet_id'),
  amount: real('amount').notNull(),
  period: text('period').notNull().default('monthly'), // monthly | weekly | yearly
  rollover: integer('rollover', { mode: 'boolean' }).default(false),
  startDate: text('start_date').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

// ─────────────────────────────────────────────
// SAVINGS GOALS
// ─────────────────────────────────────────────
export const savingsGoals = sqliteTable('savings_goals', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  targetAmount: real('target_amount').notNull(),
  currentAmount: real('current_amount').notNull().default(0),
  deadline: text('deadline'),
  icon: text('icon').notNull().default('piggy-bank'),
  color: text('color').notNull().default('#10B981'),
  monthlyContribution: real('monthly_contribution'),
  isCompleted: integer('is_completed', { mode: 'boolean' }).default(false),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

// ─────────────────────────────────────────────
// SPLIT EXPENSES
// ─────────────────────────────────────────────
export const splitExpenses = sqliteTable('split_expenses', {
  id: text('id').primaryKey(),
  transactionId: text('transaction_id').notNull(),
  personName: text('person_name').notNull(),
  amount: real('amount').notNull(),
  paidBack: integer('paid_back', { mode: 'boolean' }).default(false),
  paidDate: text('paid_date'),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

// ─────────────────────────────────────────────
// CATEGORY RULES (auto-categorisation)
// ─────────────────────────────────────────────
export const categoryRules = sqliteTable('category_rules', {
  id: text('id').primaryKey(),
  keyword: text('keyword'),
  regexPattern: text('regex_pattern'),
  categoryId: text('category_id').notNull(),
  priority: integer('priority').notNull().default(0),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

// ─────────────────────────────────────────────
// EXCHANGE RATES
// ─────────────────────────────────────────────
export const exchangeRates = sqliteTable('exchange_rates', {
  fromCurrency: text('from_currency').notNull(),
  toCurrency: text('to_currency').notNull(),
  rate: real('rate').notNull(),
  fetchedAt: text('fetched_at').notNull().default(sql`(datetime('now'))`),
});

// ─────────────────────────────────────────────
// RECEIPTS
// ─────────────────────────────────────────────
export const receipts = sqliteTable('receipts', {
  id: text('id').primaryKey(),
  transactionId: text('transaction_id').notNull(),
  filePath: text('file_path').notNull(),
  ocrText: text('ocr_text'),
  ocrAmount: real('ocr_amount'),
  ocrDate: text('ocr_date'),
  ocrMerchant: text('ocr_merchant'),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

// ─────────────────────────────────────────────
// APP SETTINGS
// ─────────────────────────────────────────────
export const appSettings = sqliteTable('app_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
});

// ─────────────────────────────────────────────
// TYPES (inferred)
// ─────────────────────────────────────────────
export type Wallet = typeof wallets.$inferSelect;
export type NewWallet = typeof wallets.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type Budget = typeof budgets.$inferSelect;
export type NewBudget = typeof budgets.$inferInsert;
export type RecurringRule = typeof recurringRules.$inferSelect;
export type SavingsGoal = typeof savingsGoals.$inferSelect;
export type SplitExpense = typeof splitExpenses.$inferSelect;
export type Tag = typeof tags.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Receipt = typeof receipts.$inferSelect;
export type CategoryRule = typeof categoryRules.$inferSelect;
