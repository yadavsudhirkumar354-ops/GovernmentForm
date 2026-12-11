import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Download,
  Info,
  Loader2,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import { downloadPdfReport } from '../lib/api';
import {
  SUPPORTED_LANGUAGES,
  type AnalyzeDocumentResponse,
  type ChecklistDocumentItem,
  type EligibilityCheckResponse,
  type LanguageCode,
  type OcrExtractionResponse,
} from '../types/formsense';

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
  { num: 2, title: 'Extract document text', desc: 'Run PyMuPDF / EasyOCR and verify text.' },
  { num: 3, title: 'Understand form fields', desc: 'Review plain-language & regional field explanations.' },
  { num: 4, title: 'Check document requirements', desc: 'Verify required, optional, and missing certificates.' },
  { num: 5, title: 'Review application information', desc: 'Check eligibility guidance and common mistakes.' },
  {
    num: 6,
    title: 'Complete application independently',
    desc: 'Fill and submit yourself on the official government portal (FormSense never auto-submits).',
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
      <div className="fs-card rounded-3xl p-10 text-center">
        <Info className="mx-auto h-10 w-10 text-blue-500" />
        <h2 className="mt-3 text-lg font-extrabold">No Active Application</h2>
        <p className="mt-1 text-sm text-[var(--fs-text-muted)]">
          Upload a form or start Demo Mode to track your 6-step application progress and generate a PDF report.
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

  const pct = Math.round((completedSteps.length / PROGRESS_STEPS.length) * 100);
  const missingDocs = checklist.filter((d) => d.status === 'missing');
  const langName = SUPPORTED_LANGUAGES.find((l) => l.code === selectedLanguage)?.name || 'English';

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
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Application Progress &amp; PDF Report</h1>
          <p className="text-sm text-[var(--fs-text-muted)]">
            Track your readiness for <span className="font-bold">{analysis.form_title}</span> and export a complete summary.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl fs-card px-4 py-2.5 text-xs font-bold hover:border-blue-400 cursor-pointer"
          >
            <Printer className="h-4 w-4 text-indigo-600" />
            Print / Browser PDF
          </button>
          <button
            onClick={() => void handleDownloadPdf()}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:opacity-95 cursor-pointer disabled:opacity-60"
          >
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Download PDF Report
          </button>
        </div>
      </div>

      {error && <p className="text-xs font-bold text-rose-600">{error}</p>}

      {/* Progress Bar & Interactive 6 Steps */}
      <div className="no-print fs-card rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--fs-text-muted)]">
              Overall Readiness Progress
            </p>
            <p className="text-2xl font-extrabold mt-0.5">
              {pct}% Complete ({completedSteps.length} of {PROGRESS_STEPS.length} steps)
            </p>
          </div>
        </div>

        <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {PROGRESS_STEPS.map((st) => {
            const done = completedSteps.includes(st.num);
            return (
              <button
                key={st.num}
                onClick={() => onToggleStep(st.num)}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition cursor-pointer ${
                  done
                    ? 'border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30'
                    : 'border-[var(--fs-border)] hover:border-blue-400'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-extrabold">
                    Step {st.num}: {st.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--fs-text-muted)]">{st.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/80 dark:bg-blue-950/30 p-3.5 text-xs text-blue-900 dark:text-blue-200">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-blue-600" />
          <span>
            FormSense prepares and explains your form but <strong>never automatically submits</strong> government applications on your behalf. Always review and submit directly on the official portal.
          </span>
        </div>
      </div>

      {/* Report Preview (Also Used When Printing via window.print()) */}
      <div className="fs-card rounded-2xl p-6 space-y-5">
        <div className="border-b border-[var(--fs-border)] pb-4">
          <h2 className="text-xl font-extrabold">Printable FormSense Report Preview</h2>
          <p className="text-xs text-[var(--fs-text-muted)] mt-1">
            Document: <strong>{ocr.filename}</strong> • Selected Language: <strong>{langName}</strong> • Fields:{' '}
            <strong>{analysis.fields.length}</strong> • Missing Docs: <strong>{missingDocs.length}</strong>
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300">
            Field Explanations ({langName})
          </h3>
          <div className="space-y-2.5">
            {analysis.fields.map((f, i) => (
              <div key={f.id} className="rounded-xl border border-[var(--fs-border)] p-3 text-xs space-y-1">
                <p className="font-extrabold">
                  {i + 1}. {f.original_field} ({f.mandatory_status.replace('_', ' ')})
                </p>
                <p>
                  <strong>English:</strong> {f.simple_explanation}
                </p>
                {f.selected_language_explanation && f.selected_language_explanation !== f.simple_explanation && (
                  <p>
                    <strong>{langName}:</strong> {f.selected_language_explanation}
                  </p>
                )}
                <p className="text-[var(--fs-text-muted)]">
                  <strong>Example:</strong> {f.example}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300 mb-2">
              Required &amp; Missing Document Checklist
            </h3>
            <ul className="space-y-1.5 text-xs">
              {checklist.map((c) => (
                <li key={c.id} className="flex items-center justify-between border-b border-[var(--fs-border)] pb-1">
                  <span>{c.name}</span>
                  <span className="font-bold uppercase">{c.status}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300 mb-2">
              Important Instructions
            </h3>
            <ul className="space-y-1.5 text-xs text-[var(--fs-text-muted)]">
              {analysis.important_instructions.map((inst) => (
                <li key={inst}>• {inst}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
