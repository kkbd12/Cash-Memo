import { ArrowRight, Download, Edit2, FilePlus2, Printer, Trash2 } from 'lucide-react';
import { CurrencyCode, ExpenseInput, ExpenseRecord } from '../types/expense';
import {
  formatDateDisplay,
  formatMoney,
  formatMonthLabel,
  formatShortMonthLabel,
  getCurrentMonthKey,
  getTodayISO,
  shiftMonthKey,
} from '../utils/formatters';
import { exportVoucherPdf } from '../utils/pdfExport';
import { QuickEntryPanel } from './QuickEntryPanel';

interface DashboardViewProps {
  expenses: ExpenseRecord[];
  loading: boolean;
  currency: CurrencyCode;
  officeName: string;
  preparedBy: string;
  editingExpense: ExpenseRecord | null;
  seeding: boolean;
  onCancelEdit: () => void;
  onSaveExpense: (
    input: ExpenseInput,
    options: { printAfterSave: boolean; editId?: string }
  ) => Promise<void>;
  onEditExpense: (expense: ExpenseRecord) => void;
  onDeleteExpense: (expense: ExpenseRecord) => void;
  onPrintVoucher: (expense: ExpenseRecord) => void;
  onSeedSamples: () => void;
  onNavigateLedger: () => void;
  onNavigateMonthly: () => void;
}

export function DashboardView({
  expenses,
  loading,
  currency,
  officeName,
  preparedBy,
  editingExpense,
  seeding,
  onCancelEdit,
  onSaveExpense,
  onEditExpense,
  onDeleteExpense,
  onPrintVoucher,
  onSeedSamples,
  onNavigateLedger,
  onNavigateMonthly,
}: DashboardViewProps) {
  const today = getTodayISO();
  const currentMonth = getCurrentMonthKey();
  const prevMonth = shiftMonthKey(currentMonth, -1);

  const totalAllTime = expenses.reduce((sum, e) => sum + e.amount, 0);
  const currentMonthExpenses = expenses.filter((e) => e.monthKey === currentMonth);
  const currentMonthTotal = currentMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const prevMonthTotal = expenses
    .filter((e) => e.monthKey === prevMonth)
    .reduce((sum, e) => sum + e.amount, 0);
  const todayTotal = expenses
    .filter((e) => e.date === today)
    .reduce((sum, e) => sum + e.amount, 0);
  const avgEntry = expenses.length > 0 ? totalAllTime / expenses.length : 0;

  let monthDeltaText = 'No prior month data';
  if (prevMonthTotal > 0) {
    const pct = ((currentMonthTotal - prevMonthTotal) / prevMonthTotal) * 100;
    const sign = pct >= 0 ? '+' : '';
    monthDeltaText = `${sign}${pct.toFixed(1)}% vs ${formatShortMonthLabel(prevMonth)}`;
  }

  // Last 6 months trend
  const sixMonthKeys = Array.from({ length: 6 }, (_, idx) => shiftMonthKey(currentMonth, idx - 5));
  const sixMonthData = sixMonthKeys.map((key) => {
    const total = expenses
      .filter((e) => e.monthKey === key)
      .reduce((sum, e) => sum + e.amount, 0);
    return { key, label: formatShortMonthLabel(key), total };
  });
  const maxMonthTotal = Math.max(...sixMonthData.map((d) => d.total), 1);

  // Category distribution across all expenses
  const categoryTotals = new Map<string, number>();
  for (const item of expenses) {
    categoryTotals.set(item.category, (categoryTotals.get(item.category) ?? 0) + item.amount);
  }
  const topCategories = Array.from(categoryTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const recentExpenses = expenses.slice(0, 8);

  return (
    <div className="space-y-6">
      {/* 4-column Total Expense KPI Strip */}
      <section
        aria-label="Expense Summary Metrics"
        className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Expenses (All-Time)</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 tracking-tight">
            {loading ? '—' : formatMoney(totalAllTime, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {expenses.length} total recorded {expenses.length === 1 ? 'entry' : 'entries'}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            This Month ({formatMonthLabel(currentMonth)})
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-teal-800 tracking-tight">
            {loading ? '—' : formatMoney(currentMonthTotal, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {currentMonthExpenses.length} entries · {monthDeltaText}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Today&apos;s Spend</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 tracking-tight">
            {loading ? '—' : formatMoney(todayTotal, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {formatDateDisplay(today)}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Average Per Entry</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 tracking-tight">
            {loading ? '—' : formatMoney(avgEntry, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across active office ledger</p>
        </div>
      </section>

      {/* Quick Entry Panel */}
      <QuickEntryPanel
        currency={currency}
        editingExpense={editingExpense}
        onCancelEdit={onCancelEdit}
        onSave={onSaveExpense}
      />

      {/* Analytics Row: 6-Month Trend + Category Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">6-Month Expense Trend</h3>
              <p className="text-xs text-slate-500 mt-0.5">Monthly office spend comparison</p>
            </div>
            <button
              type="button"
              onClick={onNavigateMonthly}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-800 hover:text-teal-900 cursor-pointer whitespace-nowrap shrink-0"
            >
              Monthly Report
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
            {sixMonthData.map((month) => {
              const heightPct = month.total > 0 ? Math.max((month.total / maxMonthTotal) * 100, 8) : 4;
              const isCurrent = month.key === currentMonth;
              return (
                <div key={month.key} className="flex flex-col items-center h-full justify-end gap-2">
                  <span className="text-[11px] font-mono tabular-nums text-slate-600 truncate max-w-full">
                    {month.total > 0 ? formatMoney(month.total, currency).replace('.00', '') : '0'}
                  </span>
                  <div className="w-full flex-1 flex items-end">
                    <div
                      title={`${formatMonthLabel(month.key)}: ${formatMoney(month.total, currency)}`}
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-md transition-all ${
                        month.total === 0
                          ? 'bg-slate-100'
                          : isCurrent
                            ? 'bg-teal-700'
                            : 'bg-slate-800'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-xs whitespace-nowrap ${
                      isCurrent ? 'font-semibold text-teal-800' : 'text-slate-500'
                    }`}
                  >
                    {month.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-slate-900">Spend by Category</h3>
            <p className="text-xs text-slate-500 mt-0.5">Cumulative distribution</p>
          </div>

          {topCategories.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Category breakdown will appear once you add expenses.
            </p>
          ) : (
            <div className="space-y-3.5">
              {topCategories.map(([cat, total]) => {
                const share = totalAllTime > 0 ? (total / totalAllTime) * 100 : 0;
                return (
                  <div key={cat} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-medium text-slate-700 truncate">{cat}</span>
                      <span className="font-mono tabular-nums text-slate-900 shrink-0">
                        {formatMoney(total, currency)} · {share.toFixed(0)}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${Math.max(share, 2)}%` }}
                        className="h-full bg-teal-700 rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Recent Expenses Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Recent Expenses</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click Print or PDF on any row to generate an individual payment voucher.
            </p>
          </div>
          {expenses.length > 0 && (
            <button
              type="button"
              onClick={onNavigateLedger}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-800 hover:text-teal-900 cursor-pointer whitespace-nowrap shrink-0"
            >
              View All ({expenses.length})
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-10 bg-slate-100 rounded-md animate-pulse" />
            ))}
          </div>
        ) : recentExpenses.length === 0 ? (
          <div className="p-10 text-center space-y-4">
            <div className="max-w-md mx-auto space-y-1.5">
              <h4 className="text-sm font-semibold text-slate-900">No office expenses recorded yet</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Use the Quick Expense Entry form above to record your first entry, or load sample
                office expenses to explore voucher printing and monthly PDF reports.
              </p>
            </div>
            <button
              type="button"
              onClick={onSeedSamples}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              {seeding ? 'Loading Sample Data...' : 'Load 6 Sample Office Entries'}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5 whitespace-nowrap">Date</th>
                  <th className="text-left font-medium px-4 py-2.5 whitespace-nowrap">Voucher</th>
                  <th className="text-left font-medium px-4 py-2.5">Description</th>
                  <th className="text-right font-medium px-4 py-2.5 whitespace-nowrap">Amount</th>
                  <th className="text-right font-medium px-5 py-2.5 whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentExpenses.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                      {formatDateDisplay(item.date)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {item.voucherNo}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 line-clamp-1">{item.description}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.category} · {item.paymentMethod}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {formatMoney(item.amount, currency)}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onPrintVoucher(item)}
                          title="Print Voucher"
                          aria-label={`Print voucher ${item.voucherNo}`}
                          className="h-8 px-2.5 inline-flex items-center gap-1 text-xs font-medium text-teal-800 hover:bg-teal-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Print</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            exportVoucherPdf({ expense: item, officeName, preparedBy, currency })
                          }
                          title="Download Voucher PDF"
                          aria-label={`Download PDF for ${item.voucherNo}`}
                          className="h-8 px-2 inline-flex items-center text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditExpense(item)}
                          title="Edit"
                          aria-label={`Edit ${item.voucherNo}`}
                          className="h-8 px-2 inline-flex items-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteExpense(item)}
                          title="Delete"
                          aria-label={`Delete ${item.voucherNo}`}
                          className="h-8 px-2 inline-flex items-center text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
