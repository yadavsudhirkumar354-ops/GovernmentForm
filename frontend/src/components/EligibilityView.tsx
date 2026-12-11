import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Info,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { checkEligibility } from '../lib/api';
import type {
  AnalyzeDocumentResponse,
  EligibilityCheckResponse,
  LanguageCode,
} from '../types/formsense';

interface EligibilityViewProps {
  analysis: AnalyzeDocumentResponse | null;
  selectedLanguage: LanguageCode;
  savedResult?: EligibilityCheckResponse | null;
  onSaveResult: (res: EligibilityCheckResponse) => void;
  onGoToUpload: () => void;
}

export const EligibilityView: React.FC<EligibilityViewProps> = ({
  analysis,
  selectedLanguage,
  savedResult,
  onSaveResult,
  onGoToUpload,
}) => {
  const [annualIncome, setAnnualIncome] = useState('');
  const [previousPct, setPreviousPct] = useState('');
  const [residentEnrolled, setResidentEnrolled] = useState('');
  const [hasBank, setHasBank] = useState('');
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!analysis) {
    return (
      <div className="fs-card rounded-3xl p-10 text-center">
        <Info className="mx-auto h-10 w-10 text-blue-500" />
        <h2 className="mt-3 text-lg font-extrabold">No Form Loaded</h2>
        <p className="mt-1 text-sm text-[var(--fs-text-muted)]">
          Upload a form or open Demo Mode first to evaluate stated eligibility rules.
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

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await checkEligibility({
        document_id: analysis.document_id,
        form_title: analysis.form_title,
        target_language: selectedLanguage,
        is_demo: analysis.analysis_mode === 'demo',
        criteria: analysis.eligibility_criteria,
        applicant_profile: {
          annual_income: annualIncome,
          previous_percentage: previousPct,
          is_resident_enrolled: residentEnrolled,
          has_aadhaar_bank: hasBank,
          custom_answers: customAnswers,
        },
      });
      onSaveResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Eligibility check failed.');
    } finally {
      setLoading(false);
    }
  };

  const statusMeta = {
    eligible_based_on_info: {
      badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      icon: CheckCircle2,
      text: 'Eligible based on provided information',
    },
    potentially_eligible: {
      badge: 'bg-blue-100 text-blue-800 border-blue-300',
      icon: HelpCircle,
      text: 'Potentially eligible',
    },
    not_enough_info: {
      badge: 'bg-amber-100 text-amber-800 border-amber-300',
      icon: AlertCircle,
      text: 'Not enough information',
    },
    appears_not_met: {
      badge: 'bg-rose-100 text-rose-800 border-rose-300',
      icon: ShieldAlert,
      text: 'Appears not to meet a stated requirement',
    },
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-extrabold">Eligibility Guidance Checker</h1>
          {analysis.analysis_mode === 'demo' && (
            <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-700">
              Sample Published Criteria (Demo)
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-[var(--fs-text-muted)]">
          Enter your details below to compare against the requirements extracted from{' '}
          <span className="font-bold">{analysis.form_title}</span>. FormSense provides guidance only and never guarantees approval.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form Inputs */}
        <form onSubmit={(e) => void handleCheck(e)} className="lg:col-span-5 fs-card rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-extrabold">Your Information</h2>

          <div>
            <label className="block text-xs font-bold mb-1">Annual Family Income (INR)</label>
            <input
              type="number"
              min="0"
              placeholder="e.g., 180000"
              value={annualIncome}
              onChange={(e) => setAnnualIncome(e.target.value)}
              className="w-full rounded-xl border border-[var(--fs-border)] bg-transparent px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Previous Qualifying Exam Percentage (%)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              placeholder="e.g., 78.5"
              value={previousPct}
              onChange={(e) => setPreviousPct(e.target.value)}
              className="w-full rounded-xl border border-[var(--fs-border)] bg-transparent px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">State Resident &amp; Recognized Institution Enrollment?</label>
            <select
              value={residentEnrolled}
              onChange={(e) => setResidentEnrolled(e.target.value)}
              className="w-full rounded-xl border border-[var(--fs-border)] bg-transparent px-3.5 py-2 text-sm"
            >
              <option value="" className="text-slate-900">Select...</option>
              <option value="yes" className="text-slate-900">Yes, resident &amp; enrolled</option>
              <option value="no" className="text-slate-900">No</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Active Aadhaar-Seeded Individual Bank Account?</label>
            <select
              value={hasBank}
              onChange={(e) => setHasBank(e.target.value)}
              className="w-full rounded-xl border border-[var(--fs-border)] bg-transparent px-3.5 py-2 text-sm"
            >
              <option value="" className="text-slate-900">Select...</option>
              <option value="yes" className="text-slate-900">Yes, active &amp; Aadhaar-seeded</option>
              <option value="no" className="text-slate-900">Not yet</option>
            </select>
          </div>

          {analysis.eligibility_criteria
            .filter((c) => !c.user_field_key)
            .map((c) => (
              <div key={c.id}>
                <label className="block text-xs font-bold mb-1">{c.criterion_name}</label>
                <select
                  value={customAnswers[c.id] || ''}
                  onChange={(e) =>
                    setCustomAnswers((prev) => ({ ...prev, [c.id]: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[var(--fs-border)] bg-transparent px-3.5 py-2 text-sm"
                >
                  <option value="" className="text-slate-900">Select...</option>
                  <option value="yes" className="text-slate-900">Meets stated criterion</option>
                  <option value="no" className="text-slate-900">Does not meet</option>
                </select>
              </div>
            ))}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3 text-sm font-bold text-white shadow-md hover:opacity-95 cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            Compare With Stated Requirements
          </button>

          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
        </form>

        {/* Results & Official Sources */}
        <div className="lg:col-span-7 space-y-5">
          {savedResult ? (
            <div className="fs-card rounded-2xl p-5 space-y-4">
              {(() => {
                const meta = statusMeta[savedResult.overall_status];
                const Icon = meta.icon;
                return (
                  <div className={`flex items-start gap-3 rounded-xl border p-4 ${meta.badge}`}>
                    <Icon className="h-5 w-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-extrabold">{savedResult.overall_label}</p>
                      <p className="mt-1 text-xs leading-relaxed">{savedResult.summary}</p>
                    </div>
                  </div>
                );
              })()}

              {savedResult.missing_information.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs">
                  <p className="font-bold text-amber-800 dark:text-amber-300">Missing Information Needed:</p>
                  <p className="mt-0.5 text-[var(--fs-text-muted)]">
                    {savedResult.missing_information.join(' • ')}
                  </p>
                </div>
              )}

              <div className="space-y-3">
                {savedResult.evaluations.map((ev) => {
                  const m = statusMeta[ev.status];
                  return (
                    <div key={ev.id} className="rounded-xl border border-[var(--fs-border)] p-3.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-extrabold">{ev.criterion_name}</p>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${m.badge}`}>
                          {m.text}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--fs-text-muted)]">
                        <span className="font-semibold">Rule:</span> {ev.stated_rule}
                      </p>
                      <p className="text-xs font-medium">{ev.explanation}</p>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-[var(--fs-text-muted)] border-t border-[var(--fs-border)] pt-3">
                {savedResult.disclaimer}
              </p>
            </div>
          ) : (
            <div className="fs-card rounded-2xl p-6 space-y-3">
              <h2 className="text-base font-extrabold">Extracted Eligibility Criteria ({analysis.eligibility_criteria.length})</h2>
              {analysis.eligibility_criteria.length === 0 ? (
                <p className="text-xs text-[var(--fs-text-muted)]">
                  No explicit numeric eligibility rules were detected inside this uploaded document. Check the official portal notification before applying.
                </p>
              ) : (
                analysis.eligibility_criteria.map((c) => (
                  <div key={c.id} className="rounded-xl border border-[var(--fs-border)] p-3.5 text-xs space-y-1">
                    <p className="font-extrabold">{c.criterion_name}</p>
                    <p className="text-[var(--fs-text-muted)]">{c.simple_explanation}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Official Government Sources */}
          <div className="fs-card rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-extrabold">Official Government Sources</h3>
            {analysis.official_sources.length > 0 ? (
              <div className="space-y-2">
                {analysis.official_sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl border border-[var(--fs-border)] p-3 hover:border-blue-500 transition"
                  >
                    <div>
                      <p className="text-xs font-bold text-blue-600">{src.title}</p>
                      <p className="text-[11px] text-[var(--fs-text-muted)]">{src.note}</p>
                    </div>
                    <ExternalLink className="h-4 w-4 text-blue-600 shrink-0" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--fs-text-muted)]">
                No official URLs were printed in the uploaded form text. FormSense never fabricates links—please check your state or national government portal directly.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
