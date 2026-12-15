import { Download, Printer, X } from 'lucide-react';
import { CurrencyCode, ExpenseRecord } from '../types/expense';
import { amountToWords, formatDateDisplay, formatMoney } from '../utils/formatters';
import { exportVoucherPdf } from '../utils/pdfExport';

interface PrintableVoucherModalProps {
  expense: ExpenseRecord;
  officeName: string;
  preparedBy: string;
  currency: CurrencyCode;
  onClose: () => void;
}

export function PrintableVoucherModal({
  expense,
  officeName,
  preparedBy,
  currency,
  onClose,
}: PrintableVoucherModalProps) {
  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    exportVoucherPdf({ expense, officeName, preparedBy, currency });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:static print:inset-auto print:bg-transparent print:p-0 print:block"
      role="dialog"
      aria-modal="true"
      aria-label="Printable Payment Voucher"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full overflow-hidden print:border-none print:rounded-none print:max-w-none">
        {/* Action Toolbar - hidden on print */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 bg-slate-50 border-b border-slate-200 no-print">
          <div className="text-sm font-semibold text-slate-900">
            Payment Voucher Preview · <span className="font-mono">{expense.voucherNo}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Voucher
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close voucher preview"
              className="h-9 w-9 inline-flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Voucher Document */}
        <div className="p-8 sm:p-10 bg-white text-slate-900 print-container">
          <div className="border border-slate-300 rounded-lg p-7 space-y-6">
            <div className="flex items-start justify-between gap-6 border-b border-slate-200 pb-5">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900">{officeName}</h2>
                <p className="text-xs text-slate-500 mt-1">Office Expense Payment Voucher</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold tracking-wider text-teal-800 uppercase">
                  Payment Voucher
                </p>
                <p className="text-sm font-mono font-semibold text-slate-900 mt-1">
                  {expense.voucherNo}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">Expense Date</span>
                <span className="font-mono font-medium text-slate-900 mt-0.5 block">
                  {formatDateDisplay(expense.date)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Category</span>
                <span className="font-medium text-slate-900 mt-0.5 block">{expense.category}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Payment Method</span>
                <span className="font-medium text-slate-900 mt-0.5 block">
                  {expense.paymentMethod}
                </span>
              </div>
              <div className="text-left sm:text-right">
                <span className="text-slate-500 block">Prepared By</span>
                <span className="font-medium text-slate-900 mt-0.5 block">{preparedBy}</span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <tr>
                    <th className="text-left font-semibold px-4 py-2.5">Particulars / Description</th>
                    <th className="text-right font-semibold px-4 py-2.5 w-40">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="px-4 py-4 text-slate-800 leading-relaxed">
                      {expense.description}
                    </td>
                    <td className="px-4 py-4 text-right font-mono font-semibold tabular-nums text-slate-900 align-top">
                      {formatMoney(expense.amount, currency)}
                    </td>
                  </tr>
                </tbody>
                <tfoot className="bg-slate-50 border-t border-slate-200">
                  <tr>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">Total Paid</td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-slate-900">
                      {formatMoney(expense.amount, currency)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
              <span className="font-medium text-slate-700">Amount in words: </span>
              {amountToWords(expense.amount, currency)}
            </div>

            <div className="grid grid-cols-3 gap-6 pt-10 text-xs text-slate-600">
              <div className="border-t border-slate-300 pt-2">
                <p className="font-medium text-slate-800">{preparedBy}</p>
                <p className="text-slate-500">Prepared By</p>
              </div>
              <div className="border-t border-slate-300 pt-2 text-center">
                <p className="font-medium text-slate-800">Accounts</p>
                <p className="text-slate-500">Verified By</p>
              </div>
              <div className="border-t border-slate-300 pt-2 text-right">
                <p className="font-medium text-slate-800">Authorized Signatory</p>
                <p className="text-slate-500">Approved / Received</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
