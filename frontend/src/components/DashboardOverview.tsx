import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileSearch,
  FileText,
  Gauge,
  MessageSquare,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ProgressBar,
  StatCard,
  type DataTableColumn,
} from './ui';
import type { ActivityEvent, AppView, DocumentSessionRecord } from '../types/formsense';

interface DashboardOverviewProps {
  history: DocumentSessionRecord[];
  activities: ActivityEvent[];
  onNavigate: (view: AppView) => void;
  onStartDemo: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  demoLoading: boolean;
  loading?: boolean;
}

const HELPFUL_TIPS = [
  'Verify extracted OCR text against your printed or PDF form before completing fields.',
  'Annual Family Income should match your official Income Certificate rather than monthly salary.',
  'Bank accounts for DBT scholarships must be active and seeded with Aadhaar.',
  'Caste or category certificates apply only when claiming a reserved category.',
];

function getTimeGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  history,
  activities,
  onNavigate,
  onStartDemo,
  onSelectSession,
  onDeleteSession,
  demoLoading,
  loading = false,
}) => {
  const [deleteTarget, setDeleteTarget] = useState<DocumentSessionRecord | null>(null);

  const totalProcessed = history.length;
  const awaitingReview = history.filter((h) => h.status === 'awaiting_review').length;
  const completedDocs = history.filter((h) => h.status === 'completed').length;
  const totalFieldsExplained = history.reduce((acc, h) => acc + h.analysis.fields.length, 0);

  const avgReadiness =
    history.length > 0
      ? Math.round(
          history.reduce((acc, h) => acc + (h.completedSteps.length / 6) * 100, 0) / history.length
        )
      : null;

  // Real progress bars derived from the most recent active document
  const latestDoc = history[0] || null;
  const uploadedPct = history.length > 0 ? 100 : 0;
  const fieldsPct = latestDoc
    ? latestDoc.completedSteps.includes(3)
      ? 100
      : latestDoc.analysis.fields.length > 0
      ? 60
      : 0
    : 0;
  const requiredDocs = latestDoc
    ? latestDoc.checklist.filter((c) => c.requirement_type === 'required')
    : [];
  const readyRequiredDocs = requiredDocs.filter(
    (c) => c.status === 'available' || c.status === 'uploaded'
  );
  const reqDocsPct =
    latestDoc && requiredDocs.length > 0
      ? Math.round((readyRequiredDocs.length / requiredDocs.length) * 100)
      : latestDoc && latestDoc.completedSteps.includes(4)
      ? 100
      : 0;
  const readinessPct = latestDoc ? Math.round((latestDoc.completedSteps.length / 6) * 100) : 0;

  const columns: DataTableColumn<DocumentSessionRecord>[] = [
    {
      key: 'name',
      header: 'Name',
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
      key: 'type',
      header: 'Type',
      render: (doc) => (
        <span className="text-[var(--fs-text-muted)]">{doc.ocr.file_type}</span>
      ),
    },
    {
      key: 'date',
      header: 'Upload date',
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
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Button variant="ghost" size="sm" onClick={() => onSelectSession(doc.id)}>
            Open
          </Button>
          <button
            type="button"
            onClick={() => setDeleteTarget(doc)}
            aria-label={`Delete ${doc.ocr.filename}`}
            title="Delete document"
            className="rounded-md p-1.5 text-[var(--fs-text-muted)] hover:bg-[var(--fs-danger-bg)] hover:text-[var(--fs-danger-text)] fs-transition cursor-pointer"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Compact Header Row (no banner) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--fs-text)]">
            {getTimeGreeting()}
          </h1>
          <p className="mt-0.5 text-[14px] text-[var(--fs-text-muted)]">
            Upload an application form to review fields, document requirements, and regional translations.
          </p>
          <p className="mt-1 text-[11px] text-[var(--fs-text-muted)]">
            Source: {latestDoc ? `${latestDoc.ocr.filename} · Last updated ${new Date(latestDoc.createdAt).toLocaleString()}` : 'Workspace storage'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="secondary"
            loading={demoLoading}
            onClick={onStartDemo}
          >
            Try sample application
          </Button>
          <Button
            variant="primary"
            icon={<UploadCloud className="h-4 w-4" strokeWidth={1.5} />}
            onClick={() => onNavigate('upload')}
          >
            Upload a document
          </Button>
        </div>
      </div>

      {/* A. Four Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Documents processed"
          value={totalProcessed}
          helper={totalProcessed === 0 ? 'No documents yet' : `${totalProcessed} saved in workspace`}
          icon={<FileText className="h-4 w-4" strokeWidth={1.5} />}
        />
        <StatCard
          label="Pending reviews"
          value={awaitingReview}
          helper={awaitingReview === 0 ? 'Nothing awaiting review' : 'Checklists or steps open'}
          icon={<Clock className="h-4 w-4" strokeWidth={1.5} />}
        />
        <StatCard
          label="Completed explanations"
          value={totalFieldsExplained}
          helper={
            totalFieldsExplained === 0
              ? 'No fields analyzed yet'
              : `Across ${completedDocs} completed form${completedDocs === 1 ? '' : 's'}`
          }
          icon={<CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />}
        />
        <StatCard
          label="Application readiness"
          value={avgReadiness !== null ? `${avgReadiness}%` : '—'}
          helper={avgReadiness !== null ? 'Average across workspace' : 'No documents yet'}
          icon={<Gauge className="h-4 w-4" strokeWidth={1.5} />}
        />
      </div>

      {/* 12-Col Grid: Main Column + 320px Right Rail on >=1280px, single column below 1024px */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-12 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Main Column */}
        <div className="lg:col-span-8 xl:col-span-1 space-y-6 min-w-0">
          {/* B. Recent Documents Table */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-[var(--fs-text)]">
                  Recent documents
                </h2>
                <p className="text-[12px] text-[var(--fs-text-muted)]">
                  Forms uploaded or opened in this workspace
                </p>
              </div>
              {history.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => onNavigate('history')}>
                  View all
                </Button>
              )}
            </div>

            <DataTable
              columns={columns}
              rows={history.slice(0, 5)}
              rowKey={(d) => d.id}
              loading={loading}
              onRowClick={(d) => onSelectSession(d.id)}
              emptyState={
                <EmptyState
                  icon={<FileText className="h-5 w-5" strokeWidth={1.5} />}
                  title="No documents yet"
                  description="Upload a PDF, JPG, or PNG application form, or load the sample scholarship application to explore field explanations."
                  action={
                    <Button variant="primary" size="sm" onClick={() => onNavigate('upload')}>
                      Upload a document
                    </Button>
                  }
                  secondaryAction={
                    <Button variant="secondary" size="sm" onClick={onStartDemo} loading={demoLoading}>
                      Try sample application
                    </Button>
                  }
                />
              }
            />
          </Card>

          {/* C. Application Progress */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-[var(--fs-text)]">
                  Application progress
                </h2>
                <p className="text-[12px] text-[var(--fs-text-muted)]">
                  {latestDoc
                    ? `Latest form: ${latestDoc.analysis.form_title}`
                    : 'Upload or select a form to track readiness steps'}
                </p>
              </div>
              {latestDoc && (
                <Button variant="ghost" size="sm" onClick={() => onNavigate('tracker')}>
                  Open tracker
                </Button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <ProgressBar label="Documents uploaded" value={uploadedPct} showPercent />
              <ProgressBar label="Fields understood" value={fieldsPct} showPercent />
              <ProgressBar
                label="Required documents completed"
                value={reqDocsPct}
                showPercent
              />
              <ProgressBar label="Overall readiness" value={readinessPct} showPercent />
            </div>
          </Card>
        </div>

        {/* Right Rail (320px on >= 1280px) */}
        <div className="lg:col-span-4 xl:col-span-1 space-y-6 min-w-0">
          {/* D. Quick Actions (4 simple list rows) */}
          <Card padding="md" className="space-y-3">
            <h2 className="text-[16px] font-semibold text-[var(--fs-text)]">Quick actions</h2>
            <div className="divide-y divide-[var(--fs-border)]">
              {[
                {
                  label: 'Upload & scan a form',
                  view: 'upload' as AppView,
                  icon: UploadCloud,
                },
                {
                  label: 'Explore form fields',
                  view: 'fields' as AppView,
                  icon: FileSearch,
                },
                {
                  label: 'Check missing documents',
                  view: 'checklist' as AppView,
                  icon: FileCheck2,
                },
                {
                  label: 'Ask FormSense Assistant',
                  view: 'assistant' as AppView,
                  icon: MessageSquare,
                },
              ].map((qa) => {
                const Icon = qa.icon;
                return (
                  <button
                    key={qa.label}
                    type="button"
                    onClick={() => onNavigate(qa.view)}
                    className="flex w-full items-center justify-between gap-2 py-2.5 text-left text-[13px] font-medium text-[var(--fs-text)] hover:text-[var(--fs-primary)] fs-transition cursor-pointer first:pt-1 last:pb-1"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0 text-[var(--fs-text-muted)]" strokeWidth={1.5} />
                      <span className="truncate">{qa.label}</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--fs-text-muted)]" strokeWidth={1.5} />
                  </button>
                );
              })}
            </div>
          </Card>

          {/* E. Recent Activity */}
          <Card padding="md" className="space-y-3">
            <h2 className="text-[16px] font-semibold text-[var(--fs-text)]">Recent activity</h2>
            {activities.length === 0 ? (
              <p className="text-[13px] text-[var(--fs-text-muted)]">
                No activity recorded yet. Actions such as OCR scans, translations, and exports appear here.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--fs-border)] max-h-60 overflow-y-auto">
                {activities.slice(0, 6).map((act) => (
                  <li key={act.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[13px] font-medium text-[var(--fs-text)] truncate">
                        {act.action}
                      </p>
                      <time
                        dateTime={act.timestamp}
                        title={new Date(act.timestamp).toLocaleString()}
                        className="text-[11px] tabular-nums text-[var(--fs-text-muted)] shrink-0"
                      >
                        {formatRelativeTime(act.timestamp)}
                      </time>
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-[var(--fs-text-muted)]">
                      {act.detail}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* F. Helpful Guidance (Static General Tips) */}
          <Card padding="md" className="space-y-2.5 bg-[var(--fs-surface-subtle)]">
            <h2 className="text-[14px] font-semibold text-[var(--fs-text)]">
              General guidance
            </h2>
            <p className="text-[11px] text-[var(--fs-text-muted)]">
              Static preparation tips (not derived from your personal records)
            </p>
            <ul className="space-y-2 pt-1 text-[12px] text-[var(--fs-text-muted)] leading-relaxed">
              {HELPFUL_TIPS.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <span aria-hidden="true" className="mt-1.5 h-1 w-1 rounded-full bg-[var(--fs-text-muted)] shrink-0" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete document from workspace"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.ocr.filename}" and its saved field explanations from this workspace?`
            : ''
        }
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteSession(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
