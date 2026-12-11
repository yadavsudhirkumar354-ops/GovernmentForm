import React from 'react';

export interface BadgeProps {
  variant?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  children,
  className = '',
}) => {
  const styles = {
    neutral:
      'bg-[var(--fs-surface-subtle)] text-[var(--fs-text-muted)] border-[var(--fs-border)]',
    info: 'bg-[var(--fs-primary-tint)] text-[var(--fs-primary-tint-text)] border-[var(--fs-border)]',
    success:
      'bg-[var(--fs-success-bg)] text-[var(--fs-success-text)] border-[var(--fs-success-border)]',
    warning:
      'bg-[var(--fs-warn-bg)] text-[var(--fs-warn-text)] border-[var(--fs-warn-border)]',
    danger:
      'bg-[var(--fs-danger-bg)] text-[var(--fs-danger-text)] border-[var(--fs-danger-border)]',
  }[variant];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[12px] font-medium leading-4 ${styles} ${className}`}
    >
      {children}
    </span>
  );
};
