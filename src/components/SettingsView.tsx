import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import {
  CURRENCY_OPTIONS,
  CurrencyCode,
  UserProfile,
  VALIDATION_LIMITS,
} from '../types/expense';

interface SettingsViewProps {
  profile: UserProfile;
  onSaveProfile: (updates: {
    displayName: string;
    officeName: string;
    currency: CurrencyCode;
  }) => Promise<void>;
}

export function SettingsView({ profile, onSaveProfile }: SettingsViewProps) {
  const [officeName, setOfficeName] = useState(profile.officeName);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [currency, setCurrency] = useState<CurrencyCode>(profile.currency);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setOfficeName(profile.officeName);
    setDisplayName(profile.displayName);
    setCurrency(profile.currency);
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (!officeName.trim()) {
      setError('Office name cannot be empty.');
      return;
    }
    if (!displayName.trim()) {
      setError('Prepared-by name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await onSaveProfile({
        officeName: officeName.trim(),
        displayName: displayName.trim(),
        currency,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
      <div className="border-b border-slate-200 pb-4 mb-6">
        <h2 className="text-base font-semibold text-slate-900">Office & Print Settings</h2>
        <p className="text-xs text-slate-500 mt-1">
          Configure your office header, signatory name, and default currency used across printed
          vouchers and PDF statements.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="office-name" className="block text-xs font-medium text-slate-700 mb-1.5">
            Office / Organization Name
          </label>
          <input
            id="office-name"
            type="text"
            required
            maxLength={VALIDATION_LIMITS.MAX_OFFICE_NAME_LEN}
            value={officeName}
            onChange={(e) => setOfficeName(e.target.value)}
            className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
          />
        </div>

        <div>
          <label htmlFor="prepared-by" className="block text-xs font-medium text-slate-700 mb-1.5">
            Prepared By (Default Signatory)
          </label>
          <input
            id="prepared-by"
            type="text"
            required
            maxLength={VALIDATION_LIMITS.MAX_DISPLAY_NAME_LEN}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
          />
        </div>

        <div>
          <label htmlFor="currency-select" className="block text-xs font-medium text-slate-700 mb-1.5">
            Currency
          </label>
          <select
            id="currency-select"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
          >
            {CURRENCY_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p className="text-xs font-medium text-rose-600" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700">
              <Check className="w-4 h-4" />
              Settings updated
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
