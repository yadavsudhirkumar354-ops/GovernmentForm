import React from 'react';

export const Skeleton: React.FC<{ className?: string }> = ({ className = 'h-4 w-full' }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-md bg-[var(--fs-surface-subtle)] border border-[var(--fs-border)] ${className}`}
  />
);

export interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showPercent?: boolean;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  label,
  showPercent = false,
  className = '',
}) => {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || showPercent) && (
        <div className="flex items-center justify-between gap-2 text-[13px]">
          {label && <span className="font-medium text-[var(--fs-text)]">{label}</span>}
          {showPercent && (
            <span className="tabular-nums text-[var(--fs-text-muted)] font-medium">{pct}%</span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-[var(--fs-surface-subtle)] border border-[var(--fs-border)]"
      >
        <div
          className="h-full rounded-full bg-[var(--fs-primary)] fs-transition"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  secondaryAction,
}) => (
  <div className="rounded-xl border border-dashed border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] px-6 py-10 text-center">
    {icon && (
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] text-[var(--fs-text-muted)]">
        {icon}
      </div>
    )}
    <h3 className="text-[15px] font-semibold text-[var(--fs-text)]">{title}</h3>
    <p className="mx-auto mt-1 max-w-md text-[13px] text-[var(--fs-text-muted)]">{description}</p>
    {(action || secondaryAction) && (
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
        {action}
        {secondaryAction}
      </div>
    )}
  </div>
);
