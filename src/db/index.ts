import { Platform } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';

export function useDatabase() {
  const sqlite = useSQLiteContext();
  return drizzle(sqlite, { schema });
}

export type Database = ReturnType<typeof useDatabase>;

export async function initializeDatabase(sqlite: import('expo-sqlite').SQLiteDatabase) {
  // WAL mode and most PRAGMAs are NOT supported in OPFS (web). Skip them on web.
  if (Platform.OS !== 'web') {
    await sqlite.execAsync('PRAGMA journal_mode = WAL;');
    await sqlite.execAsync('PRAGMA foreign_keys = ON;');
    await sqlite.execAsync('PRAGMA synchronous = NORMAL;');
    await sqlite.execAsync('PRAGMA cache_size = -8000;'); // 8MB cache
  } else {
    // Only enable foreign keys on web — safe in OPFS
    await sqlite.execAsync('PRAGMA foreign_keys = ON;');
  }

  // Create all tables
  await sqlite.execAsync(`
    CREATE TABLE IF NOT EXISTS wallets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'cash',
      currency TEXT NOT NULL DEFAULT 'INR',
      balance REAL NOT NULL DEFAULT 0,
      icon TEXT NOT NULL DEFAULT 'wallet',
      color TEXT NOT NULL DEFAULT '#2563EB',
      credit_limit REAL,
      billing_cycle_day INTEGER,
      is_archived INTEGER DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      parent_id TEXT,
      icon TEXT NOT NULL DEFAULT 'tag',
      color TEXT NOT NULL DEFAULT '#7C3AED',
      budget_monthly REAL,
      type TEXT NOT NULL DEFAULT 'expense',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_system INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL DEFAULT '#64748B',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      client TEXT,
      budget REAL,
      start_date TEXT,
      end_date TEXT,
      color TEXT NOT NULL DEFAULT '#7C3AED',
      description TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS recurring_rules (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category_id TEXT NOT NULL,
      wallet_id TEXT NOT NULL,
      frequency TEXT NOT NULL DEFAULT 'monthly',
      interval INTEGER NOT NULL DEFAULT 1,
      next_due TEXT NOT NULL,
      end_date TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      type TEXT NOT NULL DEFAULT 'expense',
      date TEXT NOT NULL,
      category_id TEXT NOT NULL,
      wallet_id TEXT NOT NULL,
      to_wallet_id TEXT,
      notes TEXT,
      tags TEXT DEFAULT '[]',
      receipt_paths TEXT DEFAULT '[]',
      recurring_id TEXT,
      project_id TEXT,
      is_transfer INTEGER DEFAULT 0,
      is_refund_expected INTEGER DEFAULT 0,
      refund_status TEXT DEFAULT 'none',
      merchant_name TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS transactions_date_idx ON transactions(date);
    CREATE INDEX IF NOT EXISTS transactions_category_idx ON transactions(category_id);
    CREATE INDEX IF NOT EXISTS transactions_wallet_idx ON transactions(wallet_id);

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      wallet_id TEXT,
      amount REAL NOT NULL,
      period TEXT NOT NULL DEFAULT 'monthly',
      rollover INTEGER DEFAULT 0,
      start_date TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS savings_goals (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      target_amount REAL NOT NULL,
      current_amount REAL NOT NULL DEFAULT 0,
      deadline TEXT,
      icon TEXT NOT NULL DEFAULT 'piggy-bank',
      color TEXT NOT NULL DEFAULT '#10B981',
      monthly_contribution REAL,
      is_completed INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS split_expenses (
      id TEXT PRIMARY KEY,
      transaction_id TEXT NOT NULL,
      person_name TEXT NOT NULL,
      amount REAL NOT NULL,
      paid_back INTEGER DEFAULT 0,
      paid_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS category_rules (
      id TEXT PRIMARY KEY,
      keyword TEXT,
      regex_pattern TEXT,
      category_id TEXT NOT NULL,
      priority INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS exchange_rates (
      from_currency TEXT NOT NULL,
      to_currency TEXT NOT NULL,
      rate REAL NOT NULL,
      fetched_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (from_currency, to_currency)
    );

    CREATE TABLE IF NOT EXISTS receipts (
      id TEXT PRIMARY KEY,
      transaction_id TEXT NOT NULL,
      file_path TEXT NOT NULL,
      ocr_text TEXT,
      ocr_amount REAL,
      ocr_date TEXT,
      ocr_merchant TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}
