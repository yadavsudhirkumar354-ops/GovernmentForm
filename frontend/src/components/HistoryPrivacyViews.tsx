import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Eye,
  FileText,
  HelpCircle,
  Lock,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import type { DocumentSessionRecord } from '../types/formsense';

interface HistoryViewProps {
  history: DocumentSessionRecord[];
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  onSelectSession,
  onDeleteSession,
}) => {
  const [query, setQuery] = useState('');

  const filtered = history.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.ocr.filename.toLowerCase().includes(q) ||
      item.analysis.form_title.toLowerCase().includes(q) ||
      item.ocr.extracted_text.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Document History &amp; Search</h1>
        <p className="text-sm text-[var(--fs-text-muted)]">
          Reopen previous uploads, search extracted text, or permanently delete stored sessions.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fs-text-muted)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search previous uploads by title, filename, or field text..."
          className="w-full rounded-xl fs-card pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="fs-card rounded-2xl p-8 text-center text-sm text-[var(--fs-text-muted)]">
          No matching document sessions found.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((doc) => (
            <div
              key={doc.id}
              className="fs-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-[220px]">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-extrabold">{doc.analysis.form_title}</p>
                    {doc.ocr.is_demo && (
                      <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-700">
                        DEMO
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--fs-text-muted)]">
                    {doc.ocr.filename} • {doc.analysis.fields.length} fields •{' '}
                    {new Date(doc.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onSelectSession(doc.id)}
                  className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Open Session
                </button>
                <button
                  onClick={() => onDeleteSession(doc.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-300 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface PrivacyAccessibilityViewProps {
  fontScale: 'normal' | 'large' | 'xl';
  onChangeFontScale: (s: 'normal' | 'large' | 'xl') => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
  supabaseConsent: boolean;
  onToggleSupabaseConsent: () => void;
  onWipeAllData: () => void;
}

export const PrivacyAccessibilityView: React.FC<PrivacyAccessibilityViewProps> = ({
  fontScale,
  onChangeFontScale,
  highContrast,
  onToggleHighContrast,
  darkMode,
  onToggleDark,
  supabaseConsent,
  onToggleSupabaseConsent,
  onWipeAllData,
}) => {
  const [wiped, setWiped] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Privacy, Accessibility &amp; Support</h1>
        <p className="text-sm text-[var(--fs-text-muted)]">
          Manage readable font sizes, high-contrast mode, data consent, and document deletion controls.
        </p>
      </div>

      {/* Accessibility Controls */}
      <div className="fs-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Eye className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-extrabold">Accessibility &amp; Display Settings</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-bold mb-2">Font Sizing</p>
            <div className="flex gap-1.5">
              {(
                [
                  { id: 'normal', label: 'Normal' },
                  { id: 'large', label: 'Large' },
                  { id: 'xl', label: 'Extra Large' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => onChangeFontScale(opt.id)}
                  className={`rounded-xl px-3 py-2 text-xs font-bold border cursor-pointer ${
                    fontScale === opt.id
                      ? 'bg-blue-600 text-white border-transparent'
                      : 'border-[var(--fs-border)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold mb-2">High-Contrast Mode</p>
            <button
              onClick={onToggleHighContrast}
              className={`rounded-xl px-4 py-2 text-xs font-bold border cursor-pointer ${
                highContrast
                  ? 'bg-purple-600 text-white border-transparent'
                  : 'border-[var(--fs-border)]'
              }`}
            >
              {highContrast ? 'High Contrast: ON' : 'High Contrast: OFF'}
            </button>
          </div>

          <div>
            <p className="text-xs font-bold mb-2">Color Theme</p>
            <button
              onClick={onToggleDark}
              className="rounded-xl px-4 py-2 text-xs font-bold border border-[var(--fs-border)] cursor-pointer"
            >
              Current: {darkMode ? 'Dark Mode' : 'Light Mode'} (Switch)
            </button>
          </div>
        </div>
      </div>

      {/* Security & Privacy */}
      <div className="fs-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-extrabold">How FormSense Protects Your Documents</h2>
        </div>

        <ul className="grid gap-2.5 sm:grid-cols-2 text-xs text-[var(--fs-text-muted)]">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            Strict file validation (PDF/JPG/PNG magic bytes &amp; 15 MB limit).
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            Transient in-memory OCR processing; raw document content is never logged.
          </li>
          <li className="flex items-start gap-2">
            <Lock className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
            API keys remain strictly in backend environment variables, never in browser code.
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            Uploaded forms are never used for AI model training.
          </li>
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--fs-border)] p-4">
          <div className="flex items-start gap-3">
            <Database className="h-5 w-5 text-purple-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-extrabold">
                Optional Cloud History Sync (Supabase: {isSupabaseConfigured ? 'Configured' : 'Not Configured'})
              </p>
              <p className="text-[11px] text-[var(--fs-text-muted)]">
                Only syncs session metadata if you sign in and explicitly grant consent.
              </p>
            </div>
          </div>
          <button
            onClick={onToggleSupabaseConsent}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
              supabaseConsent ? 'bg-emerald-600 text-white' : 'border border-[var(--fs-border)]'
            }`}
          >
            {supabaseConsent ? 'Consent Granted' : 'Local-Only (Recommended)'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/70 dark:bg-rose-950/30 p-4">
          <div>
            <p className="text-xs font-extrabold text-rose-800 dark:text-rose-200">
              Clear All Local Document History &amp; Activity
            </p>
            <p className="text-[11px] text-rose-700/80 dark:text-rose-300/80">
              Permanently deletes all saved OCR extractions, checklists, and history from this browser.
            </p>
          </div>
          <button
            onClick={() => {
              onWipeAllData();
              setWiped(true);
              setTimeout(() => setWiped(false), 2500);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {wiped ? 'All Data Cleared!' : 'Delete All Documents'}
          </button>
        </div>
      </div>

      {/* Help & Support */}
      <div className="fs-card rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-extrabold">Help &amp; Support Guide</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2 text-xs text-[var(--fs-text-muted)]">
          <div className="rounded-xl border border-[var(--fs-border)] p-3.5">
            <p className="font-bold text-[var(--fs-text)]">1. Tips for Best OCR Accuracy</p>
            <p className="mt-1">
              Scan or photograph forms under bright, even lighting without shadows. Keep pages flat and avoid cropped margins.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--fs-border)] p-3.5">
            <p className="font-bold text-[var(--fs-text)]">2. Live AI vs. Demo / Local Mode</p>
            <p className="mt-1">
              Add GEMINI_API_KEY or OPENAI_API_KEY in `.env` for live generative AI explanations and translations. Without a key, FormSense uses transparent local OCR parsing and built-in Demo Mode.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
