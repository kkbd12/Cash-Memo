import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { collection, limit, onSnapshot, query, Timestamp, where } from 'firebase/firestore';
import {
  BarChart3,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Printer,
  Settings,
  X,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExpenseLedgerView } from './components/ExpenseLedgerView';
import { MonthlyReportView } from './components/MonthlyReportView';
import { PrintableVoucherModal } from './components/PrintableVoucherModal';
import { SettingsView } from './components/SettingsView';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  createExpense,
  deleteExpense,
  ensureUserProfile,
  seedSampleExpenses,
  updateExpense,
  updateUserProfile,
} from './services/expenseService';
import {
  AppView,
  CurrencyCode,
  ExpenseInput,
  ExpenseRecord,
  UserProfile,
} from './types/expense';
import { formatMonthLabel, getCurrentMonthKey } from './utils/formatters';
import { exportLedgerPdf } from './utils/pdfExport';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function OfficeExpenseApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [loadingExpenses, setLoadingExpenses] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);
  const [voucherToPrint, setVoucherToPrint] = useState<ExpenseRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ExpenseRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setProfile(null);
        setExpenses([]);
        setLoadingExpenses(false);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    ensureUserProfile(user)
      .then((loaded) => {
        if (!cancelled) setProfile(loaded);
      })
      .catch((err) => {
        console.error(err);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid) return;

    setLoadingExpenses(true);
    const path = 'expenses';
    const liveQuery = query(collection(db, path), where('ownerId', '==', uid), limit(500));

    const unsubscribe = onSnapshot(
      liveQuery,
      (snapshot) => {
        const items: ExpenseRecord[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(data.ownerId || uid),
            amount: Number(data.amount || 0),
            date: String(data.date || ''),
            monthKey: String(data.monthKey || ''),
            description: String(data.description || ''),
            category: data.category,
            paymentMethod: data.paymentMethod,
            voucherNo: String(data.voucherNo || ''),
            createdAtMs: toMillis(data.createdAt),
            updatedAtMs: toMillis(data.updatedAt),
          };
        });

        items.sort((a, b) => {
          if (b.date !== a.date) return b.date.localeCompare(a.date);
          return b.createdAtMs - a.createdAtMs;
        });

        setExpenses(items);
        setLoadingExpenses(false);
      },
      (error) => {
        setLoadingExpenses(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return unsubscribe;
  }, [authReady, user?.uid]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm font-medium text-slate-500">Loading workspace...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const officeName = profile?.officeName || 'Head Office';
  const preparedBy = profile?.displayName || user.displayName || 'Office Admin';
  const currency: CurrencyCode = profile?.currency || 'BDT';

  const handleSaveExpense = async (
    input: ExpenseInput,
    options: { printAfterSave: boolean; editId?: string }
  ) => {
    if (options.editId) {
      await updateExpense(options.editId, input);
      if (options.printAfterSave) {
        const updatedRecord: ExpenseRecord = {
          id: options.editId,
          ownerId: user.uid,
          amount: Math.round(input.amount * 100) / 100,
          date: input.date,
          monthKey: input.date.slice(0, 7),
          description: input.description,
          category: input.category,
          paymentMethod: input.paymentMethod,
          voucherNo: input.voucherNo || '',
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
        setVoucherToPrint(updatedRecord);
      }
      return;
    }

    const newId = await createExpense(user.uid, input);
    if (options.printAfterSave) {
      const createdRecord: ExpenseRecord = {
        id: newId,
        ownerId: user.uid,
        amount: Math.round(input.amount * 100) / 100,
        date: input.date,
        monthKey: input.date.slice(0, 7),
        description: input.description,
        category: input.category,
        paymentMethod: input.paymentMethod,
        voucherNo: input.voucherNo || '',
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      setVoucherToPrint(createdRecord);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteExpense(pendingDelete.id);
      if (editingExpense?.id === pendingDelete.id) {
        setEditingExpense(null);
      }
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleSeedSamples = async () => {
    setSeeding(true);
    try {
      await seedSampleExpenses(user.uid);
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    officeName: string;
    currency: CurrencyCode;
  }) => {
    const updated = await updateUserProfile(user.uid, updates);
    setProfile(updated);
  };

  const handleGlobalExportPdf = () => {
    exportLedgerPdf({
      expenses,
      officeName,
      preparedBy,
      currency,
      title: 'Complete Office Expense Ledger',
      subtitle: `All recorded entries through ${formatMonthLabel(getCurrentMonthKey())}`,
      filename: `office-expense-ledger-${getCurrentMonthKey()}.pdf`,
    });
  };

  const navItems: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'ledger', label: 'All Expenses', icon: FileText },
    { id: 'monthly', label: 'Monthly Report', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const viewTitles: Record<AppView, string> = {
    dashboard: 'Dashboard',
    ledger: 'All Expenses',
    monthly: 'Monthly Report',
    settings: 'Settings',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className={`min-h-screen flex ${voucherToPrint ? 'no-print' : ''}`}>
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 no-print">
          <div className="h-16 px-6 flex items-center border-b border-slate-200">
            <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              LedgerDesk
            </span>
          </div>

          <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Primary Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`w-full h-10 px-3 flex items-center gap-3 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200 space-y-3">
            <div className="px-2">
              <p className="text-xs font-semibold text-slate-900 truncate">{officeName}</p>
              <p className="text-xs text-slate-500 truncate mt-0.5">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="w-full h-9 px-3 flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex no-print">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileNavOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-50 w-64 max-w-full bg-white border-r border-slate-200 flex flex-col">
              <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
                <span className="text-lg font-bold tracking-tight text-slate-900">LedgerDesk</span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation menu"
                  className="h-9 w-9 inline-flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="flex-1 px-3 py-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveView(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full h-11 px-3 flex items-center gap-3 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-teal-50 text-teal-800'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-slate-200">
                <p className="text-xs font-semibold text-slate-900 truncate px-2">{officeName}</p>
                <p className="text-xs text-slate-500 truncate px-2 mb-3">{user.email}</p>
                <button
                  type="button"
                  onClick={() => void signOut(auth)}
                  className="w-full h-10 px-3 flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
          <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden h-10 w-10 inline-flex items-center justify-center text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm truncate">
                <span className="text-slate-500 hidden sm:inline">{officeName}</span>
                <span className="text-slate-300 hidden sm:inline">/</span>
                <h1 className="font-semibold text-slate-900 truncate">
                  {viewTitles[activeView]}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleGlobalExportPdf}
                disabled={expenses.length === 0}
                className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Export PDF</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" />
                <span>Print</span>
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {activeView === 'dashboard' && (
              <DashboardView
                expenses={expenses}
                loading={loadingExpenses}
                currency={currency}
                officeName={officeName}
                preparedBy={preparedBy}
                editingExpense={editingExpense}
                seeding={seeding}
                onCancelEdit={() => setEditingExpense(null)}
                onSaveExpense={handleSaveExpense}
                onEditExpense={(item) => {
                  setEditingExpense(item);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onDeleteExpense={(item) => setPendingDelete(item)}
                onPrintVoucher={(item) => setVoucherToPrint(item)}
                onSeedSamples={() => void handleSeedSamples()}
                onNavigateLedger={() => setActiveView('ledger')}
                onNavigateMonthly={() => setActiveView('monthly')}
              />
            )}

            {activeView === 'ledger' && (
              <ExpenseLedgerView
                expenses={expenses}
                currency={currency}
                officeName={officeName}
                preparedBy={preparedBy}
                editingExpense={editingExpense}
                onCancelEdit={() => setEditingExpense(null)}
                onSaveExpense={handleSaveExpense}
                onEditExpense={(item) => {
                  setEditingExpense(item);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onDeleteExpense={(item) => setPendingDelete(item)}
                onPrintVoucher={(item) => setVoucherToPrint(item)}
              />
            )}

            {activeView === 'monthly' && (
              <MonthlyReportView
                expenses={expenses}
                currency={currency}
                officeName={officeName}
                preparedBy={preparedBy}
                onPrintVoucher={(item) => setVoucherToPrint(item)}
              />
            )}

            {activeView === 'settings' && (
              <SettingsView
                profile={
                  profile ?? {
                    uid: user.uid,
                    displayName: preparedBy,
                    officeName,
                    currency,
                  }
                }
                onSaveProfile={handleSaveProfile}
              />
            )}
          </main>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Expense Deletion"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Delete Expense Entry?</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              This will permanently remove voucher{' '}
              <span className="font-mono font-medium text-slate-900">{pendingDelete.voucherNo}</span>{' '}
              ({pendingDelete.description}). This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deleting}
                className="h-9 px-4 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deleting}
                className="h-9 px-4 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Delete Entry'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Single Voucher Modal */}
      {voucherToPrint && (
        <PrintableVoucherModal
          expense={voucherToPrint}
          officeName={officeName}
          preparedBy={preparedBy}
          currency={currency}
          onClose={() => setVoucherToPrint(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <OfficeExpenseApp />
    </ErrorBoundary>
  );
}
