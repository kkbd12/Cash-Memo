import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { FileSpreadsheet, FileText, Printer, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '../firebase';

export function AuthGate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setError(
          `Domain "${host}" is not authorized for sign-in yet. Add it in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else {
        const msg = err instanceof Error ? err.message : 'Unable to sign in right now.';
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between px-6 py-10">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <span className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap">
          LedgerDesk
        </span>
        <span className="text-xs font-medium text-slate-500">Office Expense & Voucher System</span>
      </header>

      <main className="max-w-5xl w-full mx-auto my-auto py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <p className="text-sm font-medium text-teal-700">Office Finance Ledger</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
            Record office expenses, print vouchers, and export monthly PDF reports.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-xl">
            Enter daily office spending with amount, date, and description in seconds. Keep an
            organized ledger synced to your account and download clean accounting statements anytime.
          </p>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={loading}
              className="inline-flex items-center justify-center gap-3 px-6 py-3 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              {loading ? 'Signing in...' : 'Continue with Google'}
            </button>
            {error && (
              <p className="mt-3 text-sm text-rose-600" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          <div className="p-5 flex items-start gap-4">
            <FileSpreadsheet className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Quick Daily Entry & Dashboard</h2>
              <p className="text-sm text-slate-600 mt-1">
                Log amount, date, and description with live total spend summaries.
              </p>
            </div>
          </div>
          <div className="p-5 flex items-start gap-4">
            <Printer className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Instant Printable Vouchers</h2>
              <p className="text-sm text-slate-600 mt-1">
                Print single payment vouchers with signature lines or full ledger tables.
              </p>
            </div>
          </div>
          <div className="p-5 flex items-start gap-4">
            <FileText className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Monthly Reports & PDF Download</h2>
              <p className="text-sm text-slate-600 mt-1">
                Inspect monthly category breakdowns and download clean A4 PDF statements.
              </p>
            </div>
          </div>
          <div className="p-5 flex items-start gap-4">
            <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Private Account Sync</h2>
              <p className="text-sm text-slate-600 mt-1">
                Your office entries are securely isolated to your signed-in account.
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-xs text-slate-500">
        LedgerDesk Office Accounting Workspace
      </footer>
    </div>
  );
}
