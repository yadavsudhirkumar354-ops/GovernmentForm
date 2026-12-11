import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { checkEligibility } from '../lib/api';
import type {
  AnalyzeDocumentResponse,
  EligibilityCheckResponse,
  LanguageCode,
} from '../types/formsense';
import { Badge, Button, Card, EmptyState, Input, Select } from './ui';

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
      <EmptyState
        icon={<CheckSquare className="h-5 w-5" strokeWidth={1.5} />}
        title="No form loaded"
        description="Upload a document or try the sample application first to compare your details against stated eligibility rules."
        action={
          <Button variant="primary" size="sm" onClick={onGoToUpload}>
            Go to Upload Documents
          </Button>
        }
      />
    );
  }

  const runCheck = async () => {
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runCheck();
  };

  const statusMeta = {
    eligible_based_on_info: {
      variant: 'success' as const,
      label: 'Eligible based on provided information',
    },
    potentially_eligible: {
      variant: 'info' as const,
      label: 'Potentially eligible',
    },
    not_enough_info: {
      variant: 'warning' as const,
      label: 'Not enough information',
    },
    appears_not_met: {
      variant: 'danger' as const,
      label: 'Appears not to meet a stated requirement',
    },
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] font-semibold tracking-tight text-[var(--fs-text)]">
              Eligibility Checker
            </h1>
            {analysis.analysis_mode === 'demo' && <Badge variant="info">Sample criteria</Badge>}
          </div>
          <p className="mt-0.5 text-[14px] text-[var(--fs-text-muted)]">
            Scheme: <span className="font-medium text-[var(--fs-text)]">{analysis.form_title}</span>.
            Guidance only — FormSense never invents scheme rules or guarantees approval.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Applicant Details Form */}
        <Card padding="md" className="lg:col-span-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-[16px] font-semibold text-[var(--fs-text)]">Your details</h2>

            <Input
              label="Annual family income (INR)"
              type="number"
              min="0"
              placeholder="e.g., 180000"
              value={annualIncome}
              onChange={(e) => setAnnualIncome(e.target.value)}
            />

            <Input
              label="Previous qualifying exam percentage (%)"
              type="number"
              step="0.1"
              min="0"
              max="100"
              placeholder="e.g., 78.5"
              value={previousPct}
              onChange={(e) => setPreviousPct(e.target.value)}
            />

            <Select
              label="State resident & recognized institution enrollment?"
              value={residentEnrolled}
              onChange={(e) => setResidentEnrolled(e.target.value)}
            >
              <option value="">Select...</option>
              <option value="yes">Yes, resident &amp; enrolled</option>
              <option value="no">No</option>
            </Select>

            <Select
              label="Active Aadhaar-seeded individual bank account?"
              value={hasBank}
              onChange={(e) => setHasBank(e.target.value)}
            >
              <option value="">Select...</option>
              <option value="yes">Yes, active &amp; Aadhaar-seeded</option>
              <option value="no">Not yet</option>
            </Select>

            {analysis.eligibility_criteria
              .filter((c) => !c.user_field_key)
              .map((c) => (
                <Select
                  key={c.id}
                  label={c.criterion_name}
                  value={customAnswers[c.id] || ''}
                  onChange={(e) =>
                    setCustomAnswers((prev) => ({ ...prev, [c.id]: e.target.value }))
                  }
                >
                  <option value="">Select...</option>
                  <option value="yes">Meets stated criterion</option>
                  <option value="no">Does not meet</option>
                </Select>
              ))}

            <Button
              type="submit"
              variant="primary"
              loading={loading}
              icon={!loading ? <ShieldCheck className="h-4 w-4" strokeWidth={1.5} /> : undefined}
              className="w-full"
            >
              Compare against stated requirements
            </Button>

            {error && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--fs-danger-border)] bg-[var(--fs-danger-bg)] p-3 text-[12px] text-[var(--fs-danger-text)]"
              >
                <span>{error}</span>
                <Button
                  variant="danger"
                  size="sm"
                  icon={<RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />}
                  onClick={() => void runCheck()}
                >
                  Retry
                </Button>
              </div>
            )}
          </form>
        </Card>

        {/* Results & Official Sources */}
        <div className="lg:col-span-7 space-y-5">
          {savedResult ? (
            <Card padding="md" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold text-[var(--fs-text)]">
                  Assessment summary
                </h2>
                <Badge variant={statusMeta[savedResult.overall_status].variant}>
                  {savedResult.overall_label}
                </Badge>
              </div>

              <p className="text-[13px] text-[var(--fs-text-muted)] leading-relaxed">
                {savedResult.summary}
              </p>

              {savedResult.missing_information.length > 0 && (
                <div className="rounded-lg border border-[var(--fs-warn-border)] bg-[var(--fs-warn-bg)] p-3 text-[12px] text-[var(--fs-warn-text)]">
                  <p className="font-semibold">Missing information needed:</p>
                  <p className="mt-0.5">{savedResult.missing_information.join(' · ')}</p>
                </div>
              )}

              <div className="divide-y divide-[var(--fs-border)] rounded-lg border border-[var(--fs-border)]">
                {savedResult.evaluations.map((ev) => {
                  const meta = statusMeta[ev.status];
                  return (
                    <div key={ev.id} className="p-3.5 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[var(--fs-text)]">
                          {ev.criterion_name}
                        </span>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </div>
                      <p className="text-[12px] text-[var(--fs-text-muted)]">
                        Stated rule: {ev.stated_rule}
                      </p>
                      <p className="text-[13px] text-[var(--fs-text)]">{ev.explanation}</p>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-3 text-[12px] text-[var(--fs-text-muted)]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>{savedResult.disclaimer}</span>
              </div>
            </Card>
          ) : (
            <Card padding="md" className="space-y-3">
              <h2 className="text-[16px] font-semibold text-[var(--fs-text)]">
                Extracted criteria ({analysis.eligibility_criteria.length})
              </h2>
              {analysis.eligibility_criteria.length === 0 ? (
                <p className="text-[13px] text-[var(--fs-text-muted)]">
                  No explicit numeric eligibility rules were detected inside this document. Check the official scheme notification before applying.
                </p>
              ) : (
                <div className="divide-y divide-[var(--fs-border)]">
                  {analysis.eligibility_criteria.map((c) => (
                    <div key={c.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                      <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--fs-text)]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--fs-text-muted)]" strokeWidth={1.5} />
                        {c.criterion_name}
                      </div>
                      <p className="text-[12px] text-[var(--fs-text-muted)]">{c.simple_explanation}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* Official Government Sources */}
          <Card padding="md" className="space-y-3">
            <h3 className="text-[14px] font-semibold text-[var(--fs-text)]">
              Official government sources
            </h3>
            {analysis.official_sources.length > 0 ? (
              <div className="divide-y divide-[var(--fs-border)]">
                {analysis.official_sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 hover:text-[var(--fs-primary)] fs-transition"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[var(--fs-primary)] truncate">
                        {src.title}
                      </p>
                      <p className="text-[12px] text-[var(--fs-text-muted)]">{src.note}</p>
                    </div>
                    <ExternalLink className="h-4 w-4 shrink-0 text-[var(--fs-text-muted)]" strokeWidth={1.5} />
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-[var(--fs-text-muted)]">
                No official URLs were printed in the uploaded form. FormSense does not fabricate portal links — verify details on your official state or central portal.
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
