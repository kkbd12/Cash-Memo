import React, { useEffect, useState } from 'react';
import { Check, Printer, X } from 'lucide-react';
import {
  CurrencyCode,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  ExpenseInput,
  ExpenseRecord,
  PAYMENT_METHODS,
  PaymentMethod,
  VALIDATION_LIMITS,
} from '../types/expense';
import { generateVoucherNo, getCurrencyMeta, getTodayISO } from '../utils/formatters';

interface QuickEntryPanelProps {
  currency: CurrencyCode;
  editingExpense: ExpenseRecord | null;
  onCancelEdit: () => void;
  onSave: (input: ExpenseInput, options: { printAfterSave: boolean; editId?: string }) => Promise<void>;
}

export function QuickEntryPanel({
  currency,
  editingExpense,
  onCancelEdit,
  onSave,
}: QuickEntryPanelProps) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Office Supplies');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [voucherNo, setVoucherNo] = useState(() => generateVoucherNo(getTodayISO()));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const currencyMeta = getCurrencyMeta(currency);

  useEffect(() => {
    if (editingExpense) {
      setAmount(String(editingExpense.amount));
      setDate(editingExpense.date);
      setDescription(editingExpense.description);
      setCategory(editingExpense.category);
      setPaymentMethod(editingExpense.paymentMethod);
      setVoucherNo(editingExpense.voucherNo);
      setError(null);
    } else {
      const today = getTodayISO();
      setAmount('');
      setDate(today);
      setDescription('');
      setCategory('Office Supplies');
      setPaymentMethod('Cash');
      setVoucherNo(generateVoucherNo(today));
    }
  }, [editingExpense]);

  const resetForm = () => {
    const today = getTodayISO();
    setAmount('');
    setDate(today);
    setDescription('');
    setVoucherNo(generateVoucherNo(today));
    setError(null);
  };

  const handleSubmit = async (printAfterSave: boolean) => {
    setError(null);
    setSavedFeedback(null);

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }
    if (parsedAmount > VALIDATION_LIMITS.MAX_AMOUNT) {
      setError(`Amount cannot exceed ${VALIDATION_LIMITS.MAX_AMOUNT.toLocaleString()}.`);
      return;
    }
    if (!VALIDATION_LIMITS.DATE_PATTERN.test(date)) {
      setError('Select a valid expense date.');
      return;
    }
    const cleanDesc = description.trim();
    if (!cleanDesc) {
      setError('Enter a description for this expense.');
      return;
    }
    if (cleanDesc.length > VALIDATION_LIMITS.MAX_DESCRIPTION_LEN) {
      setError(`Description must be ${VALIDATION_LIMITS.MAX_DESCRIPTION_LEN} characters or fewer.`);
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          amount: parsedAmount,
          date,
          description: cleanDesc,
          category,
          paymentMethod,
          voucherNo: voucherNo.trim() || generateVoucherNo(date),
        },
        { printAfterSave, editId: editingExpense?.id }
      );
      if (editingExpense) {
        onCancelEdit();
      } else {
        resetForm();
        if (!printAfterSave) {
          setSavedFeedback('Expense saved to ledger.');
          setTimeout(() => setSavedFeedback(null), 2600);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save expense.');
    } finally {
      setSaving(false);
    }
  };

  const onFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSubmit(false);
  };

  return (
    <section
      aria-label="Expense Entry Form"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 no-print"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {editingExpense ? `Edit Expense · ${editingExpense.voucherNo}` : 'Quick Expense Entry'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Enter amount, date, and description to record or print an office voucher immediately.
          </p>
        </div>
        {editingExpense && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Cancel Edit
          </button>
        )}
      </div>

      <form onSubmit={onFormSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-3">
            <label htmlFor="expense-amount" className="block text-xs font-medium text-slate-700 mb-1.5">
              Amount ({currencyMeta.code})
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-mono text-slate-500 pointer-events-none">
                {currencyMeta.symbol}
              </span>
              <input
                id="expense-amount"
                type="number"
                step="0.01"
                min="0.01"
                max={VALIDATION_LIMITS.MAX_AMOUNT}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full h-10 pl-8 pr-3 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
              />
            </div>
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="expense-date" className="block text-xs font-medium text-slate-700 mb-1.5">
              Date
            </label>
            <input
              id="expense-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
            />
          </div>

          <div className="sm:col-span-6">
            <label htmlFor="expense-description" className="block text-xs font-medium text-slate-700 mb-1.5">
              Description
            </label>
            <input
              id="expense-description"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.MAX_DESCRIPTION_LEN}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Printer ink, courier charge, office snacks"
              className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
          <div className="sm:col-span-3">
            <label htmlFor="expense-category" className="block text-xs font-medium text-slate-700 mb-1.5">
              Category
            </label>
            <select
              id="expense-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="expense-method" className="block text-xs font-medium text-slate-700 mb-1.5">
              Payment Method
            </label>
            <select
              id="expense-method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="expense-voucher" className="block text-xs font-medium text-slate-700 mb-1.5">
              Voucher No
            </label>
            <input
              id="expense-voucher"
              type="text"
              maxLength={VALIDATION_LIMITS.MAX_VOUCHER_LEN}
              value={voucherNo}
              onChange={(e) => setVoucherNo(e.target.value)}
              className="w-full h-10 px-3 text-xs font-mono text-slate-700 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
            />
          </div>

          <div className="sm:col-span-4 flex flex-wrap sm:flex-nowrap items-center justify-end gap-2.5">
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-4 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex-1 sm:flex-initial"
            >
              {saving ? 'Saving...' : editingExpense ? 'Save Changes' : 'Save Expense'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSubmit(true)}
              className="h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex-1 sm:flex-initial"
            >
              <Printer className="w-4 h-4 shrink-0" />
              Save & Print
            </button>
          </div>
        </div>

        {error && (
          <p className="text-xs font-medium text-rose-600" role="alert">
            {error}
          </p>
        )}
        {savedFeedback && (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700">
            <Check className="w-3.5 h-3.5" />
            {savedFeedback}
          </p>
        )}
      </form>
    </section>
  );
}
