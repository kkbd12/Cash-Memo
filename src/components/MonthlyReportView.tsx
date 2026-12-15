import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Printer } from 'lucide-react';
import { CurrencyCode, ExpenseRecord } from '../types/expense';
import {
  formatDateDisplay,
  formatMoney,
  formatMonthLabel,
  getCurrentMonthKey,
  getTodayISO,
  shiftMonthKey,
} from '../utils/formatters';
import { exportMonthlyReportPdf } from '../utils/pdfExport';

interface MonthlyReportViewProps {
  expenses: ExpenseRecord[];
  currency: CurrencyCode;
  officeName: string;
  preparedBy: string;
  onPrintVoucher: (expense: ExpenseRecord) => void;
}

export function MonthlyReportView({
  expenses,
  currency,
  officeName,
  preparedBy,
  onPrintVoucher,
}: MonthlyReportViewProps) {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());

  const prevMonthKey = shiftMonthKey(selectedMonth, -1);

  const monthExpenses = useMemo(
    () =>
      expenses
        .filter((e) => e.monthKey === selectedMonth)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [expenses, selectedMonth]
  );

  const prevMonthTotal = useMemo(
    () =>
      expenses
        .filter((e) => e.monthKey === prevMonthKey)
        .reduce((sum, e) => sum + e.amount, 0),
    [expenses, prevMonthKey]
  );

  const totalSpend = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const avgSpend = monthExpenses.length > 0 ? totalSpend / monthExpenses.length : 0;
  const highestExpense = monthExpenses.reduce<ExpenseRecord | null>(
    (max, item) => (!max || item.amount > max.amount ? item : max),
    null
  );

  let comparisonLabel = `No entries in ${formatMonthLabel(prevMonthKey)}`;
  if (prevMonthTotal > 0) {
    const diffPct = ((totalSpend - prevMonthTotal) / prevMonthTotal) * 100;
    const direction = diffPct >= 0 ? 'higher' : 'lower';
    comparisonLabel = `${Math.abs(diffPct).toFixed(1)}% ${direction} than ${formatMonthLabel(prevMonthKey)}`;
  }

  // Category Breakdown
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const item of monthExpenses) {
      const prev = map.get(item.category) ?? { count: 0, total: 0 };
      map.set(item.category, { count: prev.count + 1, total: prev.total + item.amount });
    }
    return Array.from(map.entries())
      .map(([category, stats]) => ({
        category,
        count: stats.count,
        total: stats.total,
        share: totalSpend > 0 ? (stats.total / totalSpend) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [monthExpenses, totalSpend]);

  // Daily breakdown for selected month
  const dailyData = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const map = new Map<number, number>();
    for (const item of monthExpenses) {
      const dayNum = Number(item.date.slice(8, 10));
      map.set(dayNum, (map.get(dayNum) ?? 0) + item.amount);
    }
    const result = [];
    for (let d = 1; d <= daysInMonth; d++) {
      result.push({ day: d, total: map.get(d) ?? 0 });
    }
    return result;
  }, [selectedMonth, monthExpenses]);

  const maxDailySpend = Math.max(...dailyData.map((d) => d.total), 1);

  const handleDownloadMonthlyPdf = () => {
    exportMonthlyReportPdf({
      monthKey: selectedMonth,
      expenses: monthExpenses,
      officeName,
      preparedBy,
      currency,
    });
  };

  return (
    <div className="space-y-6">
      {/* Print-Only Header */}
      <div className="hidden print:block border-b border-slate-300 pb-4 mb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{officeName}</h1>
            <p className="text-sm font-medium text-teal-800">
              Monthly Expense Report — {formatMonthLabel(selectedMonth)}
            </p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <p>Generated: {formatDateDisplay(getTodayISO())}</p>
            <p>Prepared by: {preparedBy}</p>
          </div>
        </div>
      </div>

      {/* Month Navigator & Export Toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
            aria-label="Previous month"
            className="h-9 w-9 inline-flex items-center justify-center border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <input
            type="month"
            aria-label="Select report month"
            value={selectedMonth}
            onChange={(e) => {
              if (/^[0-9]{4}-[0-9]{2}$/.test(e.target.value)) {
                setSelectedMonth(e.target.value);
              }
            }}
            className="h-9 px-3 text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
          />

          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
            aria-label="Next month"
            className="h-9 w-9 inline-flex items-center justify-center border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSelectedMonth(getCurrentMonthKey())}
            className="h-9 px-3 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer whitespace-nowrap"
          >
            Current Month
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadMonthlyPdf}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download Monthly PDF
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Report
          </button>
        </div>
      </section>

      {/* Monthly KPI Strip */}
      <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 print-container">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            {formatMonthLabel(selectedMonth)} Total
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-teal-800">
            {formatMoney(totalSpend, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{comparisonLabel}</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Vouchers</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {monthExpenses.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Entries in selected month</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Average Entry</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatMoney(avgSpend, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Mean spend per voucher</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Largest Single Expense</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {highestExpense ? formatMoney(highestExpense.amount, currency) : formatMoney(0, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {highestExpense ? highestExpense.description : 'No entries recorded'}
          </p>
        </div>
      </section>

      {/* Daily Spend Chart + Category Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Daily Spend — {formatMonthLabel(selectedMonth)}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Day-by-day expense distribution</p>
          </div>

          <div className="h-44 flex items-end gap-1 pt-4">
            {dailyData.map((d) => {
              const heightPct = d.total > 0 ? Math.max((d.total / maxDailySpend) * 100, 6) : 3;
              return (
                <div key={d.day} className="flex-1 h-full flex flex-col justify-end items-center gap-1.5">
                  <div className="w-full flex-1 flex items-end">
                    <div
                      title={`Day ${d.day}: ${formatMoney(d.total, currency)}`}
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-sm ${
                        d.total > 0 ? 'bg-teal-700' : 'bg-slate-100'
                      }`}
                    />
                  </div>
                  <span className="text-[10px] font-mono tabular-nums text-slate-400">
                    {d.day === 1 || d.day % 5 === 0 ? d.day : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">Category Breakdown</h3>
            <p className="text-xs text-slate-500 mt-0.5">{formatMonthLabel(selectedMonth)}</p>
          </div>
          {categoryBreakdown.length === 0 ? (
            <p className="p-8 text-xs text-slate-500 text-center">
              No expenses recorded for {formatMonthLabel(selectedMonth)}.
            </p>
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="text-left font-medium px-4 py-2.5">Category</th>
                  <th className="text-center font-medium px-3 py-2.5">Count</th>
                  <th className="text-right font-medium px-3 py-2.5">Share</th>
                  <th className="text-right font-medium px-4 py-2.5">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categoryBreakdown.map((row) => (
                  <tr key={row.category}>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{row.category}</td>
                    <td className="px-3 py-2.5 text-center font-mono tabular-nums text-slate-600">
                      {row.count}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {row.share.toFixed(1)}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatMoney(row.total, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Itemized Monthly Statement Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden print-container">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Itemized Statement · {formatMonthLabel(selectedMonth)}
          </h3>
          <span className="text-xs font-mono font-semibold tabular-nums text-slate-700">
            {monthExpenses.length} {monthExpenses.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {monthExpenses.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No expenses found for {formatMonthLabel(selectedMonth)}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left font-medium px-4 py-2.5">Date</th>
                  <th className="text-left font-medium px-4 py-2.5">Voucher No</th>
                  <th className="text-left font-medium px-4 py-2.5">Description</th>
                  <th className="text-left font-medium px-4 py-2.5">Category</th>
                  <th className="text-left font-medium px-4 py-2.5">Method</th>
                  <th className="text-right font-medium px-4 py-2.5">Amount</th>
                  <th className="text-right font-medium px-4 py-2.5 no-print">Voucher</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthExpenses.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                      {formatDateDisplay(item.date)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {item.voucherNo}
                    </td>
                    <td className="px-4 py-2.5 text-slate-900">{item.description}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 whitespace-nowrap">
                      {item.paymentMethod}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {formatMoney(item.amount, currency)}
                    </td>
                    <td className="px-4 py-2.5 text-right no-print">
                      <button
                        type="button"
                        onClick={() => onPrintVoucher(item)}
                        className="h-7 px-2.5 inline-flex items-center gap-1 text-xs font-medium text-teal-800 hover:bg-teal-50 rounded-md cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 border-t border-slate-200">
                <tr>
                  <td colSpan={5} className="px-4 py-3 text-xs font-semibold text-slate-700">
                    Monthly Grand Total ({formatMonthLabel(selectedMonth)})
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-slate-900">
                    {formatMoney(totalSpend, currency)}
                  </td>
                  <td className="no-print" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
