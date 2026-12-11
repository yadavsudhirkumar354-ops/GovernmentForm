import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Download,
  ListChecks,
  Printer,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { downloadPdfReport } from '../lib/api';
import {
  SUPPORTED_LANGUAGES,
  type AnalyzeDocumentResponse,
  type ChecklistDocumentItem,
  type EligibilityCheckResponse,
  type LanguageCode,
  type OcrExtractionResponse,
} from '../types/formsense';
import { Badge, Button, Card, EmptyState, ProgressBar } from './ui';

interface ProgressReportViewProps {
  ocr: OcrExtractionResponse | null;
  analysis: AnalyzeDocumentResponse | null;
  checklist: ChecklistDocumentItem[];
  eligibilityResult?: EligibilityCheckResponse | null;
  selectedLanguage: LanguageCode;
  completedSteps: number[];
  onToggleStep: (stepNum: number) => void;
  onRecordExport: () => void;
  onGoToUpload: () => void;
}

const PROGRESS_STEPS = [
  { num: 1, title: 'Upload application', desc: 'Upload PDF, JPG, PNG, or scanned form.' },
  { num: 2, title: 'Extract document text', desc: 'Run OCR / PDF extraction and verify text.' },
  { num: 3, title: 'Understand form fields', desc: 'Review plain-language and regional explanations.' },
  { num: 4, title: 'Check document requirements', desc: 'Mark required and optional documents ready.' },
  { num: 5, title: 'Review application information', desc: 'Check eligibility criteria and common mistakes.' },
  {
    num: 6,
    title: 'Complete application independently',
    desc: 'Submit directly on the official government portal (FormSense never auto-submits).',
  },
];

export const ProgressReportView: React.FC<ProgressReportViewProps> = ({
  ocr,
  analysis,
  checklist,
  eligibilityResult,
  selectedLanguage,
  completedSteps,
  onToggleStep,
  onRecordExport,
  onGoToUpload,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!ocr || !analysis) {
    return (
      <EmptyState
        icon={<ListChecks className="h-5 w-5" strokeWidth={1.5} />}
        title="No active application"
        description="Upload a document or try the sample application to track the 6-step checklist and generate a PDF report."
        action={
          <Button variant="primary" size="sm" onClick={onGoToUpload}>
            Go to Upload Documents
          </Button>
        }
      />
    );
  }

  const pct = Math.round((completedSteps.length / PROGRESS_STEPS.length) * 100);
  const missingDocs = checklist.filter((d) => d.status === 'missing');
  const readyDocs = checklist.filter((d) => d.status === 'available' || d.status === 'uploaded');
  const langName = SUPPORTED_LANGUAGES.find((l) => l.code === selectedLanguage)?.name || 'English';

  const requiredFieldsCount = analysis.fields.filter((f) => f.mandatory_status === 'mandatory').length;
  const optionalFieldsCount = analysis.fields.length - requiredFieldsCount;
  const requiredDocsCount = checklist.filter((c) => c.requirement_type === 'required').length;
  const optionalDocsCount = checklist.length - requiredDocsCount;

  const chartData = [
    {
      category: 'Form Fields',
      Required: requiredFieldsCount,
      OptionalOrOther: optionalFieldsCount,
    },
    {
      category: 'Documents',
      Required: requiredDocsCount,
      OptionalOrOther: optionalDocsCount,
    },
    {
      category: 'Doc Status',
      Required: readyDocs.length,
      OptionalOrOther: missingDocs.length,
    },
  ];

  const handleDownloadPdf = async () => {
    setDownloading(true);
    setError(null);
    try {
      const blob = await downloadPdfReport({
        document_name: ocr.filename,
        form_title: analysis.form_title,
        selected_language: selectedLanguage,
        summary: analysis.summary,
        fields: analysis.fields,
        checklist,
        important_instructions: analysis.important_instructions,
        eligibility_summary: eligibilityResult?.summary || null,
        eligibility_evaluations: eligibilityResult?.evaluations || [],
        completed_steps: completedSteps,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `FormSense_Report_${ocr.filename.replace(/\W+/g, '_')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      onRecordExport();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--fs-text)]">
            Progress &amp; Reports
          </h1>
          <p className="mt-0.5 text-[14px] text-[var(--fs-text-muted)]">
            Track readiness for <span className="font-medium text-[var(--fs-text)]">{analysis.form_title}</span> and export a PDF summary.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<Printer className="h-3.5 w-3.5" strokeWidth={1.5} />}
            onClick={() => window.print()}
          >
            Print / Browser PDF
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={downloading}
            icon={!downloading ? <Download className="h-3.5 w-3.5" strokeWidth={1.5} /> : undefined}
            onClick={() => void handleDownloadPdf()}
          >
            Download PDF report
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--fs-danger-border)] bg-[var(--fs-danger-bg)] p-3 text-[13px] text-[var(--fs-danger-text)]"
        >
          {error}
        </div>
      )}

      {/* Progress Tracker + Restrained Chart */}
      <div className="no-print grid gap-6 lg:grid-cols-12">
        <Card padding="md" className="lg:col-span-7 space-y-4">
          <ProgressBar
            label={`Overall readiness (${completedSteps.length} of ${PROGRESS_STEPS.length} steps)`}
            value={pct}
            showPercent
          />

          <div className="grid gap-2.5 sm:grid-cols-2">
            {PROGRESS_STEPS.map((st) => {
              const done = completedSteps.includes(st.num);
              return (
                <button
                  key={st.num}
                  type="button"
                  onClick={() => onToggleStep(st.num)}
                  className={`flex items-start gap-2.5 rounded-lg border p-3 text-left fs-transition cursor-pointer ${
                    done
                      ? 'border-[var(--fs-success-border)] bg-[var(--fs-success-bg)]'
                      : 'border-[var(--fs-border)] bg-[var(--fs-surface)] hover:bg-[var(--fs-surface-subtle)]'
                  }`}
                >
                  {done ? (
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--fs-success-text)] shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                  ) : (
                    <Circle
                      className="h-4 w-4 text-[var(--fs-text-muted)] shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                  )}
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--fs-text)]">
                      {st.num}. {st.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[var(--fs-text-muted)]">{st.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-3 text-[12px] text-[var(--fs-text-muted)]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>
              FormSense helps you prepare and verify your form, and never submits government applications automatically.
            </span>
          </div>
        </Card>

        <Card padding="md" className="lg:col-span-5 flex flex-col justify-between space-y-3">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--fs-text)]">Form breakdown</h2>
            <p className="text-[12px] text-[var(--fs-text-muted)]">
              Live counts extracted from your uploaded document
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fs-border)" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 12, fill: 'var(--fs-text-muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--fs-text-muted)' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="Required"
                  name="Required / Ready"
                  fill="#1d4ed8"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="OptionalOrOther"
                  name="Optional / Missing"
                  fill="#6b7280"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Printable Report Preview */}
      <Card padding="lg" className="space-y-5">
        <div className="border-b border-[var(--fs-border)] pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[18px] font-semibold text-[var(--fs-text)]">
              Report preview
            </h2>
            <Badge variant="info">{langName}</Badge>
          </div>
          <p className="mt-1 text-[13px] text-[var(--fs-text-muted)]">
            Document: <strong className="text-[var(--fs-text)]">{ocr.filename}</strong> · Fields:{' '}
            <strong className="text-[var(--fs-text)]">{analysis.fields.length}</strong> · Missing docs:{' '}
            <strong className="text-[var(--fs-text)]">{missingDocs.length}</strong>
          </p>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-[14px] font-semibold text-[var(--fs-text)]">
            Field explanations ({langName})
          </h3>
          <div className="divide-y divide-[var(--fs-border)] rounded-lg border border-[var(--fs-border)]">
            {analysis.fields.map((f, i) => (
              <div key={f.id} className="p-3 text-[13px] space-y-1">
                <p className="font-semibold text-[var(--fs-text)]">
                  {i + 1}. {f.original_field}{' '}
                  <span className="font-normal text-[var(--fs-text-muted)]">
                    ({f.mandatory_status.replace('_', ' ')})
                  </span>
                </p>
                <p className="text-[var(--fs-text)]">
                  <span className="font-medium">English:</span> {f.simple_explanation}
                </p>
                {f.selected_language_explanation &&
                  f.selected_language_explanation !== f.simple_explanation && (
                    <p className="text-[var(--fs-text)]">
                      <span className="font-medium">{langName}:</span>{' '}
                      {f.selected_language_explanation}
                    </p>
                  )}
                <p className="text-[12px] text-[var(--fs-text-muted)]">
                  Example: {f.example}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <h3 className="text-[14px] font-semibold text-[var(--fs-text)] mb-2">
              Document checklist
            </h3>
            <ul className="divide-y divide-[var(--fs-border)] rounded-lg border border-[var(--fs-border)] text-[13px]">
              {checklist.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <span className="text-[var(--fs-text)]">{c.name}</span>
                  <Badge
                    variant={
                      c.status === 'available' || c.status === 'uploaded'
                        ? 'success'
                        : c.status === 'missing'
                        ? 'warning'
                        : 'neutral'
                    }
                  >
                    {c.status}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-[14px] font-semibold text-[var(--fs-text)] mb-2">
              Important instructions
            </h3>
            <ul className="space-y-1.5 text-[13px] text-[var(--fs-text-muted)]">
              {analysis.important_instructions.map((inst) => (
                <li key={inst} className="flex items-start gap-2">
                  <span aria-hidden="true" className="mt-2 h-1 w-1 rounded-full bg-[var(--fs-text-muted)] shrink-0" />
                  <span>{inst}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
};
