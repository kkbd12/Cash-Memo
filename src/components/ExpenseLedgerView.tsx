import { useMemo, useState } from 'react';
import { Download, Edit2, FileSpreadsheet, Printer, Search, Trash2 } from 'lucide-react';
import { CurrencyCode, EXPENSE_CATEGORIES, ExpenseInput, ExpenseRecord } from '../types/expense';
import { formatDateDisplay, formatMoney, formatMonthLabel, getTodayISO } from '../utils/formatters';
import { exportExpensesCsv, exportLedgerPdf, exportVoucherPdf } from '../utils/pdfExport';
import { QuickEntryPanel } from './QuickEntryPanel';

interface ExpenseLedgerViewProps {
  expenses: ExpenseRecord[];
  currency: CurrencyCode;
  officeName: string;
  preparedBy: string;
  editingExpense: ExpenseRecord | null;
  onCancelEdit: () => void;
  onSaveExpense: (
    input: ExpenseInput,
    options: { printAfterSave: boolean; editId?: string }
  ) => Promise<void>;
  onEditExpense: (expense: ExpenseRecord) => void;
  onDeleteExpense: (expense: ExpenseRecord) => void;
  onPrintVoucher: (expense: ExpenseRecord) => void;
}

export function ExpenseLedgerView({
  expenses,
  currency,
  officeName,
  preparedBy,
  editingExpense,
  onCancelEdit,
  onSaveExpense,
  onEditExpense,
  onDeleteExpense,
  onPrintVoucher,
}: ExpenseLedgerViewProps) {
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    expenses.forEach((e) => set.add(e.monthKey));
    return Array.from(set).sort().reverse();
  }, [expenses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((item) => {
      if (monthFilter !== 'all' && item.monthKey !== monthFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (q) {
        const matchDesc = item.description.toLowerCase().includes(q);
        const matchVoucher = item.voucherNo.toLowerCase().includes(q);
        const matchCat = item.category.toLowerCase().includes(q);
        if (!matchDesc && !matchVoucher && !matchCat) return false;
      }
      return true;
    });
  }, [expenses, search, monthFilter, categoryFilter]);

  const filteredTotal = filtered.reduce((sum, item) => sum + item.amount, 0);

  const filterSubtitle = [
    monthFilter === 'all' ? 'All Months' : formatMonthLabel(monthFilter),
    categoryFilter === 'all' ? 'All Categories' : categoryFilter,
    search.trim() ? `Query: "${search.trim()}"` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleDownloadPdf = () => {
    exportLedgerPdf({
      expenses: filtered,
      officeName,
      preparedBy,
      currency,
      title: 'Office Expense Statement',
      subtitle: filterSubtitle,
      filename: `office-expenses-${monthFilter === 'all' ? 'all' : monthFilter}.pdf`,
    });
  };

  const handleDownloadCsv = () => {
    exportExpensesCsv(
      filtered,
      `office-expenses-${monthFilter === 'all' ? 'all' : monthFilter}.csv`
    );
  };

  return (
    <div className="space-y-6">
      {/* Print-Only Statement Header */}
      <div className="hidden print:block border-b border-slate-300 pb-4 mb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{officeName}</h1>
            <p className="text-sm text-teal-800 font-medium">Office Expense Statement</p>
            <p className="text-xs text-slate-600 mt-1">{filterSubtitle}</p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <p>Generated: {formatDateDisplay(getTodayISO())}</p>
            <p>Prepared by: {preparedBy}</p>
            <p className="font-mono font-bold text-slate-900 text-sm mt-1">
              Total: {formatMoney(filteredTotal, currency)}
            </p>
          </div>
        </div>
      </div>

      {editingExpense && (
        <QuickEntryPanel
          currency={currency}
          editingExpense={editingExpense}
          onCancelEdit={onCancelEdit}
          onSave={onSaveExpense}
        />
      )}

      {/* Filter & Export Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search description or voucher no..."
              className="w-full h-10 pl-9 pr-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Filter by month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
            >
              <option value="all">All Months</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
            >
              <option value="all">All Categories</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="text-xs text-slate-600">
            Showing <span className="font-semibold text-slate-900 tabular-nums">{filtered.length}</span>{' '}
            {filtered.length === 1 ? 'entry' : 'entries'} · Filtered Total:{' '}
            <span className="font-mono font-bold tabular-nums text-slate-900">
              {formatMoney(filteredTotal, currency)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={filtered.length === 0}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={filtered.length === 0}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={filtered.length === 0}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Ledger
            </button>
          </div>
        </div>
      </section>

      {/* Ledger Data Grid */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden print-container">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-900">No matching expenses found</p>
            <p className="text-xs text-slate-500">
              Adjust your search or month/category filters to view expense records.
            </p>
            {(search || monthFilter !== 'all' || categoryFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setMonthFilter('all');
                  setCategoryFilter('all');
                }}
                className="mt-2 inline-flex px-3.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 rounded-lg hover:bg-teal-100 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left font-medium px-4 py-2.5 whitespace-nowrap">Date</th>
                  <th className="text-left font-medium px-4 py-2.5 whitespace-nowrap">Voucher No</th>
                  <th className="text-left font-medium px-4 py-2.5">Description</th>
                  <th className="text-left font-medium px-4 py-2.5 whitespace-nowrap">Category</th>
                  <th className="text-left font-medium px-4 py-2.5 whitespace-nowrap">Method</th>
                  <th className="text-right font-medium px-4 py-2.5 whitespace-nowrap">Amount</th>
                  <th className="text-right font-medium px-4 py-2.5 whitespace-nowrap no-print">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                      {formatDateDisplay(item.date)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {item.voucherNo}
                    </td>
                    <td className="px-4 py-3 text-slate-900">{item.description}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {item.paymentMethod}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {formatMoney(item.amount, currency)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap no-print">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onPrintVoucher(item)}
                          title="Print Voucher"
                          aria-label={`Print voucher ${item.voucherNo}`}
                          className="h-8 px-2 inline-flex items-center text-teal-800 hover:bg-teal-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            exportVoucherPdf({ expense: item, officeName, preparedBy, currency })
                          }
                          title="Download Voucher PDF"
                          aria-label={`Download PDF for ${item.voucherNo}`}
                          className="h-8 px-2 inline-flex items-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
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
              <tfoot className="bg-slate-50 border-t border-slate-200">
                <tr>
                  <td colSpan={5} className="px-4 py-3 text-xs font-semibold text-slate-700">
                    Total ({filtered.length} {filtered.length === 1 ? 'entry' : 'entries'})
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-slate-900 whitespace-nowrap">
                    {formatMoney(filteredTotal, currency)}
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
