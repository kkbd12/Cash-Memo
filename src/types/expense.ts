export const EXPENSE_CATEGORIES = [
  'Office Supplies',
  'Utilities & Rent',
  'Travel & Transport',
  'Meals & Refreshments',
  'Equipment & IT',
  'Maintenance',
  'Salaries & Petty Cash',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const PAYMENT_METHODS = [
  'Cash',
  'Bank Transfer',
  'Corporate Card',
  'Mobile Banking',
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const CURRENCY_OPTIONS = [
  { code: 'BDT', symbol: '৳', pdfPrefix: 'BDT', label: 'BDT (৳) — Bangladeshi Taka', wordUnit: 'Taka' },
  { code: 'USD', symbol: '$', pdfPrefix: 'USD', label: 'USD ($) — US Dollar', wordUnit: 'Dollars' },
  { code: 'EUR', symbol: '€', pdfPrefix: 'EUR', label: 'EUR (€) — Euro', wordUnit: 'Euros' },
  { code: 'GBP', symbol: '£', pdfPrefix: 'GBP', label: 'GBP (£) — British Pound', wordUnit: 'Pounds' },
  { code: 'INR', symbol: '₹', pdfPrefix: 'INR', label: 'INR (₹) — Indian Rupee', wordUnit: 'Rupees' },
] as const;

export type CurrencyCode = (typeof CURRENCY_OPTIONS)[number]['code'];

// Validation constants synchronized verbatim with firebase-blueprint.json
export const VALIDATION_LIMITS = {
  MAX_AMOUNT: 100000000,
  MAX_DESCRIPTION_LEN: 300,
  MAX_DISPLAY_NAME_LEN: 100,
  MAX_OFFICE_NAME_LEN: 120,
  MAX_VOUCHER_LEN: 32,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  MONTH_PATTERN: /^[0-9]{4}-[0-9]{2}$/,
  VOUCHER_PATTERN: /^[A-Za-z0-9_\-]+$/,
} as const;

export interface ExpenseRecord {
  id: string;
  ownerId: string;
  amount: number;
  date: string;
  monthKey: string;
  description: string;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  voucherNo: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ExpenseInput {
  amount: number;
  date: string;
  description: string;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  voucherNo?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  officeName: string;
  currency: CurrencyCode;
}

export type AppView = 'dashboard' | 'ledger' | 'monthly' | 'settings';
