import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck2,
  HelpCircle,
  Info,
  Upload,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { ChecklistDocumentItem } from '../types/formsense';

interface ChecklistViewProps {
  formTitle?: string;
  checklist: ChecklistDocumentItem[];
  onUpdateStatus: (docId: string, status: ChecklistDocumentItem['status']) => void;
  onGoToUpload: () => void;
}

export const ChecklistView: React.FC<ChecklistViewProps> = ({
  formTitle,
  checklist,
  onUpdateStatus,
  onGoToUpload,
}) => {
  if (!formTitle) {
    return (
      <div className="fs-card rounded-3xl p-10 text-center">
        <Info className="mx-auto h-10 w-10 text-blue-500" />
        <h2 className="mt-3 text-lg font-extrabold">No Form Loaded</h2>
        <p className="mt-1 text-sm text-[var(--fs-text-muted)]">
          Upload a form or load Demo Mode to extract required &amp; optional documents from its instructions.
        </p>
        <button
          onClick={onGoToUpload}
          className="mt-4 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
        >
          Go to Upload &amp; OCR
        </button>
      </div>
    );
  }

  const requiredDocs = checklist.filter((d) => d.requirement_type === 'required');
  const optionalDocs = checklist.filter((d) => d.requirement_type === 'optional');
  const unclearDocs = checklist.filter((d) => d.requirement_type === 'unclear');
  const missingDocs = checklist.filter((d) => d.status === 'missing');
  const readyDocs = checklist.filter((d) => d.status === 'available' || d.status === 'uploaded');
  const pendingDocs = checklist.filter((d) => d.status === 'pending');

  const chartData = [
    { name: 'Available / Uploaded', value: readyDocs.length, color: '#10b981' },
    { name: 'Pending', value: pendingDocs.length, color: '#6366f1' },
    { name: 'Missing', value: missingDocs.length, color: '#f59e0b' },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Intelligent Document Checklist</h1>
          <p className="text-sm text-[var(--fs-text-muted)]">
            Extracted strictly from the instructions of <span className="font-bold">{formTitle}</span>. Mark documents as Available, Pending, or Uploaded.
          </p>
        </div>
      </div>

      {/* Summary Cards + Chart */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8 grid gap-3 sm:grid-cols-4">
          <div className="fs-card rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase text-[var(--fs-text-muted)]">Required</p>
            <p className="mt-1 text-2xl font-extrabold text-blue-600">{requiredDocs.length}</p>
          </div>
          <div className="fs-card rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase text-[var(--fs-text-muted)]">Optional / Conditional</p>
            <p className="mt-1 text-2xl font-extrabold text-purple-600">
              {optionalDocs.length + unclearDocs.length}
            </p>
          </div>
          <div className="fs-card rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase text-[var(--fs-text-muted)]">Ready / Uploaded</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-600">{readyDocs.length}</p>
          </div>
          <div className="fs-card rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase text-[var(--fs-text-muted)]">Missing</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-600">{missingDocs.length}</p>
          </div>
        </div>

        <div className="lg:col-span-4 fs-card rounded-2xl p-4 flex items-center gap-4">
          <div className="h-24 w-24 shrink-0">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData} dataKey="value" innerRadius={24} outerRadius={40} paddingAngle={3}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-full border border-dashed text-[10px]">
                0 items
              </div>
            )}
          </div>
          <div className="text-xs space-y-1">
            <p className="font-extrabold">Readiness Overview</p>
            <p className="text-[var(--fs-text-muted)]">
              {checklist.length === 0
                ? 'No attachment rules detected in text.'
                : `${readyDocs.length} of ${checklist.length} documents ready.`}
            </p>
          </div>
        </div>
      </div>

      {checklist.length === 0 ? (
        <div className="fs-card rounded-2xl p-6 text-sm text-[var(--fs-text-muted)]">
          No explicit supporting document list was detected inside the uploaded form instructions. FormSense does not assume documents unless stated by the application.
        </div>
      ) : (
        <div className="space-y-3">
          {checklist.map((item) => {
            const typeBadge =
              item.requirement_type === 'required'
                ? 'bg-rose-100 text-rose-700'
                : item.requirement_type === 'optional'
                ? 'bg-purple-100 text-purple-700'
                : 'bg-amber-100 text-amber-800';

            return (
              <div
                key={item.id}
                className="fs-card rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-blue-600" />
                    <h2 className="text-base font-extrabold">
                      {item.translated_name || item.name}
                    </h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${typeBadge}`}>
                      {item.requirement_type === 'required'
                        ? 'Required'
                        : item.requirement_type === 'optional'
                        ? 'Optional (Only if applicable)'
                        : 'Unclear / Conditional'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--fs-text-muted)] leading-relaxed">
                    {item.reason_from_form}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 shrink-0">
                  {(
                    [
                      { id: 'available', label: 'Available', icon: CheckCircle2 },
                      { id: 'uploaded', label: 'Uploaded', icon: Upload },
                      { id: 'pending', label: 'Pending', icon: Clock },
                      { id: 'missing', label: 'Missing', icon: AlertTriangle },
                    ] as const
                  ).map((st) => {
                    const Icon = st.icon;
                    const active = item.status === st.id;
                    return (
                      <button
                        key={st.id}
                        onClick={() => onUpdateStatus(item.id, st.id)}
                        className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white border-transparent shadow-sm'
                            : 'border-[var(--fs-border)] text-[var(--fs-text-muted)] hover:border-blue-400'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {missingDocs.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/80 dark:bg-amber-950/30 p-4 flex items-start gap-3">
          <HelpCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-900 dark:text-amber-200">
            <p className="font-extrabold">Missing Documents Alert ({missingDocs.length})</p>
            <p className="mt-0.5">
              Prepare or upload: {missingDocs.map((d) => d.name).join(', ')} before starting your final application submission.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
