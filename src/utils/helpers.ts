import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, subMonths, eachDayOfInterval, parseISO, isToday, isYesterday } from 'date-fns';

export const formatCurrency = (amount: number, currency = 'INR', blur = false): string => {
  if (blur) return '••••';
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(Math.abs(amount));
  } catch {
    return `${currency} ${Math.abs(amount).toFixed(2)}`;
  }
};

export const formatCompact = (amount: number, currency = 'INR'): string => {
  const abs = Math.abs(amount);
  if (abs >= 10_000_000) return `${currency} ${(abs / 10_000_000).toFixed(1)}Cr`;
  if (abs >= 100_000) return `${currency} ${(abs / 100_000).toFixed(1)}L`;
  if (abs >= 1_000) return `${currency} ${(abs / 1_000).toFixed(1)}K`;
  return formatCurrency(amount, currency);
};

export const formatDate = (dateStr: string): string => {
  try {
    const date = parseISO(dateStr);
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'dd MMM yyyy');
  } catch {
    return dateStr;
  }
};

export const formatDateShort = (dateStr: string): string => {
  try {
    return format(parseISO(dateStr), 'dd MMM');
  } catch {
    return dateStr;
  }
};

export const getCurrentMonthRange = () => ({
  start: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
  end: format(endOfMonth(new Date()), 'yyyy-MM-dd'),
});

export const getMonthRange = (monthsAgo = 0) => {
  const date = subMonths(new Date(), monthsAgo);
  return {
    start: format(startOfMonth(date), 'yyyy-MM-dd'),
    end: format(endOfMonth(date), 'yyyy-MM-dd'),
    label: format(date, 'MMM yyyy'),
  };
};

export const getLast30Days = () => {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 29);
  return eachDayOfInterval({ start, end }).map(d => format(d, 'yyyy-MM-dd'));
};

export const getLast12Months = () =>
  Array.from({ length: 12 }, (_, i) => getMonthRange(11 - i));

export const evaluateExpression = (expr: string): number | null => {
  // Safe arithmetic evaluator: supports +, -, *, /
  const sanitized = expr.replace(/[^0-9+\-*/.]/g, '');
  try {
    // eslint-disable-next-line no-new-func
    const result = Function(`'use strict'; return (${sanitized})`)();
    if (typeof result === 'number' && isFinite(result)) return result;
    return null;
  } catch {
    return null;
  }
};

export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export const groupByDate = <T extends { date: string }>(items: T[]): Record<string, T[]> => {
  return items.reduce((acc, item) => {
    const key = item.date.slice(0, 10);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {} as Record<string, T[]>);
};

export const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  CAD: 'CA$',
  AUD: 'A$',
  SGD: 'S$',
  AED: 'د.إ',
  CNY: '¥',
};

export const getCurrencySymbol = (currency: string): string =>
  CURRENCY_SYMBOLS[currency] ?? currency;
