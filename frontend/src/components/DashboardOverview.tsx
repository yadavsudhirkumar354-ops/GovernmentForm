import React from 'react';
import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  Globe2,
  Lightbulb,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  SUPPORTED_LANGUAGES,
  type ActivityEvent,
  type AppView,
  type DocumentSessionRecord,
  type LanguageCode,
} from '../types/formsense';

interface DashboardOverviewProps {
  history: DocumentSessionRecord[];
  activities: ActivityEvent[];
  selectedLanguage: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onNavigate: (view: AppView) => void;
  onStartDemo: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  demoLoading: boolean;
}

const HELPFUL_TIPS = [
  'Always verify extracted OCR text against your printed form before filling fields.',
  'Annual Family Income should match your official Income Certificate — do not enter monthly salary.',
  'Bank accounts for DBT scholarships must be active and seeded with your Aadhaar.',
  'Caste / Category Certificates are required only when applying under a reserved category.',
];

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  history,
  activities,
  selectedLanguage,
  onChangeLanguage,
  onNavigate,
  onStartDemo,
  onSelectSession,
  onDeleteSession,
  demoLoading,
}) => {
  const totalProcessed = history.length;
  const awaitingReview = history.filter((h) => h.status === 'awaiting_review').length;
  const completedCount = history.filter((h) => h.status === 'completed').length;
  const totalFieldsExplained = history.reduce((acc, h) => acc + h.analysis.fields.length, 0);

  const chartData =
    history.length > 0
      ? history.slice(0, 5).map((h) => ({
          name: h.ocr.filename.slice(0, 14) + (h.ocr.filename.length > 14 ? '…' : ''),
          Fields: h.analysis.fields.length,
          ReadyDocs: h.checklist.filter((c) => c.status === 'available' || c.status === 'uploaded').length,
          MissingDocs: h.checklist.filter((c) => c.status === 'missing').length,
        }))
      : [
          { name: 'No Uploads Yet', Fields: 0, ReadyDocs: 0, MissingDocs: 0 },
        ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" /> Welcome to FormSense Workspace
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Understand Any Form Before You Apply
            </h1>
            <p className="text-sm text-blue-100 leading-relaxed">
              Upload a PDF, image, or scanned government form to extract every field, translate instructions into 9 languages, detect missing documents, and download a clean guidance report.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              onClick={() => onNavigate('upload')}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-blue-700 shadow-lg hover:bg-blue-50 transition cursor-pointer"
            >
              <UploadCloud className="h-4 w-4" />
              Upload New Document
            </button>
            <button
              onClick={onStartDemo}
              disabled={demoLoading}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/40 bg-white/15 px-4 py-3 text-sm font-bold text-white backdrop-blur hover:bg-white/25 transition cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {demoLoading ? 'Loading Demo...' : 'Try Sample Scholarship (Demo)'}
            </button>
          </div>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="fs-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--fs-text-muted)]">
              Total Processed
            </span>
            <FileText className="h-5 w-5 text-blue-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold">{totalProcessed}</p>
          <p className="mt-1 text-xs text-[var(--fs-text-muted)]">Documents analyzed in workspace</p>
        </div>

        <div className="fs-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--fs-text-muted)]">
              Awaiting Review
            </span>
            <Clock className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold">{awaitingReview}</p>
          <p className="mt-1 text-xs text-[var(--fs-text-muted)]">Forms with pending checklist or steps</p>
        </div>

        <div className="fs-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--fs-text-muted)]">
              Completed Explanations
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold">{totalFieldsExplained}</p>
          <p className="mt-1 text-xs text-[var(--fs-text-muted)]">
            Across {completedCount} completed form{completedCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="fs-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--fs-text-muted)]">
              Language Preference
            </span>
            <Globe2 className="h-5 w-5 text-purple-600" />
          </div>
          <select
            aria-label="Preferred Explanation Language"
            value={selectedLanguage}
            onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
            className="mt-2 w-full rounded-xl border border-[var(--fs-border)] bg-transparent px-3 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} className="text-slate-900">
                {l.name} ({l.native})
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-[11px] text-[var(--fs-text-muted)]">
            Applied automatically to field guides
          </p>
        </div>
      </div>

      {/* Main Grid: Chart + Quick Actions + Recent Documents + Activity + Tips */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Interactive Chart & Recent Documents */}
        <div className="lg:col-span-8 space-y-6">
          <div className="fs-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-extrabold">Document Fields & Checklist Readiness</h2>
                <p className="text-xs text-[var(--fs-text-muted)]">
                  Live overview of your processed documents (empty until you upload or run Demo Mode).
                </p>
              </div>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="Fields" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="ReadyDocs" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="MissingDocs" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Documents */}
          <div className="fs-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-extrabold">Recent Documents</h2>
              <button
                onClick={() => onNavigate('history')}
                className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                View All History
              </button>
            </div>
            {history.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--fs-border)] p-8 text-center">
                <UploadCloud className="mx-auto h-10 w-10 text-blue-500/70" />
                <p className="mt-3 text-sm font-bold">No documents processed yet</p>
                <p className="mt-1 text-xs text-[var(--fs-text-muted)]">
                  Upload a PDF/image form or launch the Sample Scholarship Demo to explore all features.
                </p>
                <div className="mt-4 flex justify-center gap-2.5">
                  <button
                    onClick={() => onNavigate('upload')}
                    className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    Upload Document
                  </button>
                  <button
                    onClick={onStartDemo}
                    className="rounded-xl border border-purple-300 px-4 py-2 text-xs font-bold text-purple-700 dark:text-purple-300 cursor-pointer"
                  >
                    Load Demo Form
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {history.slice(0, 4).map((doc) => {
                  const pct = Math.round((doc.completedSteps.length / 6) * 100);
                  return (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--fs-border)] p-3.5 hover:border-blue-400 transition"
                    >
                      <button
                        onClick={() => onSelectSession(doc.id)}
                        className="flex items-center gap-3 text-left flex-1 min-w-[200px] cursor-pointer"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-bold">{doc.analysis.form_title}</p>
                            {doc.ocr.is_demo && (
                              <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-700">
                                DEMO
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--fs-text-muted)]">
                            {doc.analysis.fields.length} fields • {pct}% progress •{' '}
                            {new Date(doc.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onSelectSession(doc.id)}
                          className="rounded-lg bg-blue-600/10 px-3 py-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-600/20 cursor-pointer"
                        >
                          Open
                        </button>
                        <button
                          onClick={() => onDeleteSession(doc.id)}
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          title="Delete document from history"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Quick Actions, Activity, Helpful Tips */}
        <div className="lg:col-span-4 space-y-6">
          <div className="fs-card rounded-2xl p-5">
            <h2 className="text-base font-extrabold mb-3">Quick Actions</h2>
            <div className="grid gap-2.5">
              {[
                { label: 'Upload & Scan Form (OCR)', view: 'upload' as AppView, icon: UploadCloud },
                { label: 'View Field Explanations', view: 'fields' as AppView, icon: FileText },
                { label: 'Check Missing Documents', view: 'checklist' as AppView, icon: FileCheck2 },
                { label: 'Ask FormSense Assistant', view: 'assistant' as AppView, icon: Bot },
              ].map((qa) => {
                const Icon = qa.icon;
                return (
                  <button
                    key={qa.label}
                    onClick={() => onNavigate(qa.view)}
                    className="flex items-center justify-between rounded-xl border border-[var(--fs-border)] px-3.5 py-2.5 text-xs font-bold hover:border-blue-500 hover:bg-blue-500/5 transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-blue-600" />
                      {qa.label}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--fs-text-muted)]" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="fs-card rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="h-4 w-4 text-purple-600" />
              <h2 className="text-base font-extrabold">Recent Activity</h2>
            </div>
            {activities.length === 0 ? (
              <p className="text-xs text-[var(--fs-text-muted)]">
                Your uploads, translations, and report exports will appear here.
              </p>
            ) : (
              <ul className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                {activities.slice(0, 6).map((act) => (
                  <li key={act.id} className="border-l-2 border-indigo-500 pl-3 text-xs">
                    <p className="font-bold">{act.action}</p>
                    <p className="text-[var(--fs-text-muted)]">{act.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/20 border border-amber-200/70 p-5">
            <div className="flex items-center gap-2 mb-2.5 text-amber-800 dark:text-amber-300">
              <Lightbulb className="h-4 w-4" />
              <h2 className="text-sm font-extrabold">Helpful Form Tips</h2>
            </div>
            <ul className="space-y-2 text-xs text-amber-900/85 dark:text-amber-200/80">
              {HELPFUL_TIPS.map((tip) => (
                <li key={tip}>• {tip}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
