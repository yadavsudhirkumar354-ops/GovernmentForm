import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Upload,
} from 'lucide-react';
import type { AppView, ChecklistDocumentItem } from '../types/formsense';
import { Badge, Button, Card, EmptyState, ProgressBar, Select, StatCard } from './ui';

interface ChecklistViewProps {
  formTitle?: string;
  checklist: ChecklistDocumentItem[];
  onUpdateStatus: (docId: string, status: ChecklistDocumentItem['status']) => void;
  onGoToUpload: () => void;
  onNavigate?: (view: AppView) => void;
}

export const ChecklistView: React.FC<ChecklistViewProps> = ({
  formTitle,
  checklist,
  onUpdateStatus,
  onGoToUpload,
  onNavigate,
}) => {
  if (!formTitle) {
    return (
      <EmptyState
        icon={<FileCheck2 className="h-5 w-5" strokeWidth={1.5} />}
        title="No form loaded"
        description="Upload an application form or load the sample application to extract required and optional documents."
        action={
          <Button variant="primary" size="sm" onClick={onGoToUpload}>
            Go to Upload Documents
          </Button>
        }
      />
    );
  }

  const requiredDocs = checklist.filter((d) => d.requirement_type === 'required');
  const optionalDocs = checklist.filter((d) => d.requirement_type !== 'required');
  const missingDocs = checklist.filter((d) => d.status === 'missing');
  const completedDocs = checklist.filter(
    (d) => d.status === 'available' || d.status === 'uploaded'
  );
  const progressPct =
    checklist.length > 0 ? Math.round((completedDocs.length / checklist.length) * 100) : 0;

  const renderStatusBadge = (status: ChecklistDocumentItem['status']) => {
    if (status === 'available') return <Badge variant="success">Verified</Badge>;
    if (status === 'uploaded') return <Badge variant="info">Uploaded</Badge>;
    if (status === 'pending') return <Badge variant="neutral">Pending</Badge>;
    return <Badge variant="warning">Missing</Badge>;
  };

  const renderGroup = (title: string, items: ChecklistDocumentItem[], emptyMsg: string) => (
    <Card padding="md" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[16px] font-semibold text-[var(--fs-text)]">{title}</h2>
        <span className="text-[12px] tabular-nums text-[var(--fs-text-muted)]">
          {items.length} item{items.length === 1 ? '' : 's'}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-[13px] text-[var(--fs-text-muted)]">{emptyMsg}</p>
      ) : (
        <div className="divide-y divide-[var(--fs-border)]">
          {items.map((item) => {
            const isComplete = item.status === 'available' || item.status === 'uploaded';
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-1 md:flex-row md:items-center md:justify-between"
              >
                <div className="space-y-1 min-w-0 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-semibold text-[var(--fs-text)]">
                      {item.translated_name || item.name}
                    </span>
                    {renderStatusBadge(item.status)}
                    {item.requirement_type === 'unclear' && (
                      <Badge variant="neutral">Conditional</Badge>
                    )}
                  </div>
                  <p className="text-[13px] text-[var(--fs-text-muted)] leading-relaxed">
                    {item.reason_from_form}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="w-36">
                    <Select
                      aria-label={`Status for ${item.name}`}
                      value={item.status}
                      onChange={(e) =>
                        onUpdateStatus(item.id, e.target.value as ChecklistDocumentItem['status'])
                      }
                    >
                      <option value="missing">Missing</option>
                      <option value="pending">Pending</option>
                      <option value="uploaded">Uploaded</option>
                      <option value="available">Verified / Ready</option>
                    </Select>
                  </div>

                  {!isComplete ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />}
                      onClick={() => onUpdateStatus(item.id, 'available')}
                    >
                      Mark as complete
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Upload className="h-3.5 w-3.5" strokeWidth={1.5} />}
                      onClick={() => onUpdateStatus(item.id, 'uploaded')}
                    >
                      Uploaded
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-[var(--fs-text)]">
          Document Checklist
        </h1>
        <p className="mt-0.5 text-[14px] text-[var(--fs-text-muted)]">
          Requirements extracted directly from{' '}
          <span className="font-medium text-[var(--fs-text)]">{formTitle}</span>. Changes save automatically.
        </p>
      </div>

      {/* Summary & Progress */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Required" value={requiredDocs.length} helper="Explicitly required by form" />
        <StatCard
          label="Optional / Conditional"
          value={optionalDocs.length}
          helper="Only when applicable"
        />
        <StatCard
          label="Completed"
          value={completedDocs.length}
          helper="Marked uploaded or verified"
        />
        <StatCard label="Missing" value={missingDocs.length} helper="Still needed before applying" />
      </div>

      <Card padding="md" className="space-y-2">
        <ProgressBar
          label={`Document readiness (${completedDocs.length} of ${checklist.length})`}
          value={progressPct}
          showPercent
        />
      </Card>

      {checklist.length === 0 ? (
        <Card padding="md">
          <p className="text-[13px] text-[var(--fs-text-muted)]">
            No supporting document list was detected inside the uploaded instructions. FormSense never assumes requirements that are not stated by the form.
          </p>
        </Card>
      ) : (
        <div className="space-y-5">
          {renderGroup(
            'Required documents',
            requiredDocs,
            'No unconditionally required attachments were detected in this form.'
          )}
          {renderGroup(
            'Optional & conditional documents',
            optionalDocs,
            'No conditional or optional documents were detected in this form.'
          )}
        </div>
      )}

      {/* Next Step Callout */}
      <Card
        padding="md"
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-[var(--fs-surface-subtle)]"
      >
        <div className="space-y-0.5">
          <p className="text-[14px] font-semibold text-[var(--fs-text)]">
            {missingDocs.length > 0
              ? `Next step: Prepare ${missingDocs.length} missing document${missingDocs.length === 1 ? '' : 's'}`
              : 'All listed documents are marked complete'}
          </p>
          <p className="text-[13px] text-[var(--fs-text-muted)]">
            {missingDocs.length > 0
              ? `Remaining: ${missingDocs.map((d) => d.name).join(', ')}.`
              : 'Continue to Eligibility Checker or generate your PDF guidance report.'}
          </p>
        </div>
        {onNavigate && (
          <Button
            variant="primary"
            size="sm"
            icon={<ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />}
            onClick={() => onNavigate('eligibility')}
            className="shrink-0"
          >
            Check eligibility
          </Button>
        )}
      </Card>
    </div>
  );
};
