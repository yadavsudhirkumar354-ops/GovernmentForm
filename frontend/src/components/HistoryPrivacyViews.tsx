import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  History,
  Lock,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { HealthResponse } from '../lib/api';
import { isSupabaseConfigured } from '../lib/supabase';
import type { DocumentSessionRecord } from '../types/formsense';
import type { FontSizePreset } from './PortalChrome';
import type { ThemePreference } from './Sidebar';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  type DataTableColumn,
} from './ui';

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
  const [deleteTarget, setDeleteTarget] = useState<DocumentSessionRecord | null>(null);

  const filtered = history.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.ocr.filename.toLowerCase().includes(q) ||
      item.analysis.form_title.toLowerCase().includes(q) ||
      item.ocr.extracted_text.toLowerCase().includes(q)
    );
  });

  const columns: DataTableColumn<DocumentSessionRecord>[] = [
    {
      key: 'title',
      header: 'Form title',
      render: (doc) => (
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate font-medium text-[var(--fs-text)]">
              {doc.analysis.form_title}
            </span>
            {doc.ocr.is_demo && <Badge variant="info">Sample</Badge>}
          </div>
          <p className="truncate text-[12px] text-[var(--fs-text-muted)]">{doc.ocr.filename}</p>
        </div>
      ),
    },
    {
      key: 'fields',
      header: 'Fields',
      render: (doc) => (
        <span className="tabular-nums text-[var(--fs-text-muted)]">
          {doc.analysis.fields.length}
        </span>
      ),
    },
    {
      key: 'created',
      header: 'Date',
      render: (doc) => (
        <span className="tabular-nums text-[var(--fs-text-muted)]">
          {new Date(doc.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (doc) =>
        doc.status === 'completed' ? (
          <Badge variant="success">Completed</Badge>
        ) : (
          <Badge variant="warning">Pending review</Badge>
        ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (doc) => (
        <div
          className="inline-flex items-center justify-end gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <Button variant="secondary" size="sm" onClick={() => onSelectSession(doc.id)}>
            Open
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />}
            onClick={() => setDeleteTarget(doc)}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-[var(--fs-text)]">
          Document History
        </h1>
        <p className="mt-0.5 text-[14px] text-[var(--fs-text-muted)]">
          Search previous uploads, reopen saved sessions, or permanently remove documents.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fs-text-muted)]"
          strokeWidth={1.5}
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title, filename, or field text..."
          aria-label="Search document history"
          className="h-9 w-full rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] pl-9 pr-3 text-[13px] text-[var(--fs-text)] placeholder:text-[var(--fs-text-muted)]"
        />
      </div>

      <Card padding="md">
        <DataTable
          columns={columns}
          rows={filtered}
          rowKey={(d) => d.id}
          onRowClick={(d) => onSelectSession(d.id)}
          emptyState={
            <EmptyState
              icon={<History className="h-5 w-5" strokeWidth={1.5} />}
              title="No matching documents"
              description={
                query.trim()
                  ? 'Try a different keyword or clear your search query.'
                  : 'Uploaded forms and demo sessions will appear here.'
              }
            />
          }
        />
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete document"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.ocr.filename}" from your workspace${
                deleteTarget.storagePath ? ' and private storage' : ''
              }?`
            : ''
        }
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteSession(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};

interface PrivacyAccessibilityViewProps {
  fontScale: FontSizePreset;
  onChangeFontScale: (s: FontSizePreset) => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  themePreference: ThemePreference;
  onChangeTheme: (mode: ThemePreference) => void;
  supabaseConsent: boolean;
  onToggleSupabaseConsent: () => void;
  onWipeAllData: () => void;
  health: HealthResponse | null;
}

export const PrivacyAccessibilityView: React.FC<PrivacyAccessibilityViewProps> = ({
  fontScale,
  onChangeFontScale,
  highContrast,
  onToggleHighContrast,
  themePreference,
  onChangeTheme,
  supabaseConsent,
  onToggleSupabaseConsent,
  onWipeAllData,
  health,
}) => {
  const [confirmWipe, setConfirmWipe] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-[var(--fs-text)]">
          Privacy &amp; Accessibility
        </h1>
        <p className="mt-0.5 text-[14px] text-[var(--fs-text-muted)]">
          Configure readability settings, document storage consent, data deletion, and system status.
        </p>
      </div>

      {/* Accessibility Settings */}
      <Card padding="md" className="space-y-4">
        <h2 className="text-[16px] font-semibold text-[var(--fs-text)]">
          Accessibility &amp; display
        </h2>

        <div className="grid gap-5 sm:grid-cols-3">
          <div className="space-y-2">
            <p className="text-[13px] font-medium text-[var(--fs-text)]">Text size</p>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'small', label: '90% (A−)' },
                  { id: 'normal', label: '100% (A)' },
                  { id: 'large', label: '115% (A+)' },
                ] as const
              ).map((opt) => (
                <Button
                  key={opt.id}
                  size="sm"
                  variant={fontScale === opt.id ? 'primary' : 'secondary'}
                  onClick={() => onChangeFontScale(opt.id)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[13px] font-medium text-[var(--fs-text)]">Contrast</p>
            <Button
              size="sm"
              variant={highContrast ? 'primary' : 'secondary'}
              onClick={onToggleHighContrast}
            >
              {highContrast ? 'High contrast: On' : 'High contrast: Off'}
            </Button>
          </div>

          <div className="space-y-2">
            <p className="text-[13px] font-medium text-[var(--fs-text)]">Color theme</p>
            <div className="flex flex-wrap gap-1.5">
              {(['light', 'dark', 'system'] as const).map((mode) => (
                <Button
                  key={mode}
                  size="sm"
                  variant={themePreference === mode ? 'primary' : 'secondary'}
                  onClick={() => onChangeTheme(mode)}
                >
                  {mode[0].toUpperCase() + mode.slice(1)}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Security & Privacy Controls */}
      <Card padding="md" className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--fs-text-muted)]" strokeWidth={1.5} />
          <h2 className="text-[16px] font-semibold text-[var(--fs-text)]">
            Privacy &amp; data protection
          </h2>
        </div>

        <ul className="grid gap-2.5 sm:grid-cols-2 text-[13px] text-[var(--fs-text-muted)]">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-[var(--fs-success-text)] shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>Magic-byte and file-size validation (15 MB limit) on PDF, JPG, and PNG uploads.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-[var(--fs-success-text)] shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>Transient in-memory OCR processing; raw document text is never logged.</span>
          </li>
          <li className="flex items-start gap-2">
            <Lock className="h-4 w-4 text-[var(--fs-text-muted)] shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>API keys stay strictly server-side and are never exposed in frontend code.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-[var(--fs-success-text)] shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>Uploaded forms are never used for AI model training.</span>
          </li>
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-3.5">
          <div className="flex items-start gap-2.5">
            <Database className="h-4 w-4 text-[var(--fs-text-muted)] shrink-0 mt-0.5" strokeWidth={1.5} />
            <div>
              <p className="text-[13px] font-medium text-[var(--fs-text)]">
                Cloud history &amp; private storage sync
              </p>
              <p className="text-[12px] text-[var(--fs-text-muted)]">
                {isSupabaseConfigured
                  ? 'Syncs only when signed in and storage consent is granted.'
                  : 'Supabase cloud credentials are not configured; running locally.'}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant={supabaseConsent ? 'primary' : 'secondary'}
            onClick={onToggleSupabaseConsent}
          >
            {supabaseConsent ? 'Consent granted' : 'Local-only'}
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--fs-danger-border)] bg-[var(--fs-danger-bg)] p-3.5">
          <div>
            <p className="text-[13px] font-semibold text-[var(--fs-danger-text)]">
              Delete all local document history
            </p>
            <p className="text-[12px] text-[var(--fs-danger-text)]">
              Clears all saved OCR extractions, field notes, and activity stored in this browser.
            </p>
          </div>
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />}
            onClick={() => setConfirmWipe(true)}
          >
            Delete all documents
          </Button>
        </div>
      </Card>

      {/* System Status (moved out of primary header pills) */}
      <Card padding="md" className="space-y-3">
        <h2 className="text-[16px] font-semibold text-[var(--fs-text)]">System status</h2>
        <div className="grid gap-3 sm:grid-cols-3 text-[13px]">
          <div className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-3">
            <p className="text-[12px] text-[var(--fs-text-muted)]">OCR engine</p>
            <p className="mt-1 font-medium text-[var(--fs-text)]">
              {health ? `${health.ocr_engine.toUpperCase()} + PyMuPDF` : 'Connecting...'}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-3">
            <p className="text-[12px] text-[var(--fs-text-muted)]">AI analysis</p>
            <p className="mt-1 font-medium text-[var(--fs-text)]">
              {isSupabaseConfigured
                ? 'Google Gemini (Supabase / Backend)'
                : health?.llm_provider === 'gemini'
                ? 'Google Gemini'
                : 'Local / Demo mode'}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-3">
            <p className="text-[12px] text-[var(--fs-text-muted)]">Database &amp; auth</p>
            <p className="mt-1 font-medium text-[var(--fs-text)]">
              {isSupabaseConfigured ? 'Supabase connected' : 'Local browser storage'}
            </p>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmWipe}
        title="Delete all local document data?"
        description="This removes all saved forms, explanations, and recent activity from this browser. This action cannot be undone."
        confirmLabel="Delete all"
        danger
        onCancel={() => setConfirmWipe(false)}
        onConfirm={() => {
          onWipeAllData();
          setConfirmWipe(false);
        }}
      />
    </div>
  );
};
