import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CurrencyCode, ExpenseRecord } from '../types/expense';
import {
  amountToWords,
  formatDateDisplay,
  formatMoneyPdf,
  formatMonthLabel,
  getTodayISO,
} from './formatters';

interface LedgerPdfOptions {
  expenses: ExpenseRecord[];
  officeName: string;
  preparedBy: string;
  currency: CurrencyCode;
  title: string;
  subtitle: string;
  filename: string;
}

export function exportLedgerPdf({
  expenses,
  officeName,
  preparedBy,
  currency,
  title,
  subtitle,
  filename,
}: LedgerPdfOptions): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const totalAmount = expenses.reduce((sum, item) => sum + item.amount, 0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(officeName || 'Office Expense Ledger', 14, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(15, 118, 110);
  doc.text(title, 14, 25);

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(subtitle, 14, 30);
  doc.text(`Generated: ${formatDateDisplay(getTodayISO())}  |  Prepared by: ${preparedBy}`, 14, 35);

  // Summary bar
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.rect(14, 40, 182, 14, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(`Total Entries: ${expenses.length}`, 19, 49);
  doc.text(`Total Expense: ${formatMoneyPdf(totalAmount, currency)}`, 191, 49, { align: 'right' });

  const rows = expenses.map((item, idx) => [
    String(idx + 1),
    formatDateDisplay(item.date),
    item.voucherNo,
    item.description,
    item.category,
    item.paymentMethod,
    formatMoneyPdf(item.amount, currency),
  ]);

  autoTable(doc, {
    startY: 59,
    head: [['#', 'Date', 'Voucher', 'Description', 'Category', 'Method', 'Amount']],
    body: rows,
    foot: [['', '', '', 'Grand Total', '', '', formatMoneyPdf(totalAmount, currency)]],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 23 },
      2: { cellWidth: 26 },
      3: { cellWidth: 52 },
      4: { cellWidth: 28 },
      5: { cellWidth: 20 },
      6: { cellWidth: 24, halign: 'right' },
    },
  });

  doc.save(filename);
}

interface MonthlyReportPdfOptions {
  monthKey: string;
  expenses: ExpenseRecord[];
  officeName: string;
  preparedBy: string;
  currency: CurrencyCode;
}

export function exportMonthlyReportPdf({
  monthKey,
  expenses,
  officeName,
  preparedBy,
  currency,
}: MonthlyReportPdfOptions): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const monthTitle = formatMonthLabel(monthKey);
  const totalAmount = expenses.reduce((sum, item) => sum + item.amount, 0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(officeName || 'Office Expense Ledger', 14, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(15, 118, 110);
  doc.text(`Monthly Expense Report — ${monthTitle}`, 14, 25);

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Generated: ${formatDateDisplay(getTodayISO())}  |  Prepared by: ${preparedBy}`, 14, 30);

  // Category Breakdown
  const catMap = new Map<string, { count: number; total: number }>();
  for (const item of expenses) {
    const prev = catMap.get(item.category) ?? { count: 0, total: 0 };
    catMap.set(item.category, { count: prev.count + 1, total: prev.total + item.amount });
  }
  const categoryRows = Array.from(catMap.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .map(([cat, stats]) => [
      cat,
      String(stats.count),
      totalAmount > 0 ? `${((stats.total / totalAmount) * 100).toFixed(1)}%` : '0.0%',
      formatMoneyPdf(stats.total, currency),
    ]);

  autoTable(doc, {
    startY: 36,
    head: [['Category Summary', 'Entries', 'Share', 'Total']],
    body: categoryRows.length ? categoryRows : [['No entries recorded', '0', '0%', formatMoneyPdf(0, currency)]],
    foot: [['Total Monthly Spend', String(expenses.length), '100%', formatMoneyPdf(totalAmount, currency)]],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 118, 110],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
    },
    columnStyles: {
      1: { halign: 'center', cellWidth: 22 },
      2: { halign: 'right', cellWidth: 22 },
      3: { halign: 'right', cellWidth: 36 },
    },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 85;

  const itemRows = expenses.map((item, idx) => [
    String(idx + 1),
    formatDateDisplay(item.date),
    item.voucherNo,
    item.description,
    item.category,
    item.paymentMethod,
    formatMoneyPdf(item.amount, currency),
  ]);

  autoTable(doc, {
    startY: finalY + 8,
    head: [['#', 'Date', 'Voucher', 'Description', 'Category', 'Method', 'Amount']],
    body: itemRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 22 },
      2: { cellWidth: 26 },
      3: { cellWidth: 54 },
      4: { cellWidth: 28 },
      5: { cellWidth: 20 },
      6: { cellWidth: 24, halign: 'right' },
    },
  });

  doc.save(`monthly-expense-report-${monthKey}.pdf`);
}

interface VoucherPdfOptions {
  expense: ExpenseRecord;
  officeName: string;
  preparedBy: string;
  currency: CurrencyCode;
}

export function exportVoucherPdf({
  expense,
  officeName,
  preparedBy,
  currency,
}: VoucherPdfOptions): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setDrawColor(203, 213, 225);
  doc.rect(14, 14, 182, 128);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text(officeName || 'Office Expense Ledger', 20, 25);

  doc.setFontSize(11);
  doc.setTextColor(15, 118, 110);
  doc.text('PAYMENT VOUCHER', 190, 25, { align: 'right' });

  doc.setDrawColor(226, 232, 240);
  doc.line(20, 31, 190, 31);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Voucher No: ${expense.voucherNo}`, 20, 40);
  doc.text(`Date: ${formatDateDisplay(expense.date)}`, 190, 40, { align: 'right' });
  doc.text(`Category: ${expense.category}`, 20, 47);
  doc.text(`Method: ${expense.paymentMethod}`, 190, 47, { align: 'right' });

  autoTable(doc, {
    startY: 54,
    margin: { left: 20, right: 20 },
    head: [['Description of Expense', 'Amount']],
    body: [[expense.description, formatMoneyPdf(expense.amount, currency)]],
    foot: [['Total Paid', formatMoneyPdf(expense.amount, currency)]],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 10,
      cellPadding: 4,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
    },
    footStyles: {
      fillColor: [248, 250, 252],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
    },
    columnStyles: {
      1: { halign: 'right', cellWidth: 44 },
    },
  });

  const afterTableY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 92;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Amount in words: ${amountToWords(expense.amount, currency)}`, 20, afterTableY + 8);

  doc.setFont('helvetica', 'normal');
  doc.line(20, 126, 68, 126);
  doc.line(82, 126, 130, 126);
  doc.line(142, 126, 190, 126);

  doc.setFontSize(8.5);
  doc.text(`Prepared by: ${preparedBy}`, 20, 132);
  doc.text('Verified by', 106, 132, { align: 'center' });
  doc.text('Approved / Received', 166, 132, { align: 'center' });

  doc.save(`voucher-${expense.voucherNo}.pdf`);
}

export function exportExpensesCsv(expenses: ExpenseRecord[], filename: string): void {
  const headers = ['Date', 'Voucher No', 'Description', 'Category', 'Payment Method', 'Amount'];
  const escape = (val: string | number) => {
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };
  const lines = [
    headers.join(','),
    ...expenses.map((e) =>
      [e.date, e.voucherNo, e.description, e.category, e.paymentMethod, e.amount.toFixed(2)]
        .map(escape)
        .join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
