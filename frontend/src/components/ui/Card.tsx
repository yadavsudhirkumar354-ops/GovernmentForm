import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  padding = 'md',
  className = '',
  children,
  ...props
}) => {
  const pad = {
    none: '',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6',
  }[padding];

  return (
    <div
      className={`rounded-xl bg-[var(--fs-surface)] border border-[var(--fs-border)] ${pad} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon?: React.ReactNode;
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, helper, icon }) => {
  return (
    <Card padding="sm" className="flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--fs-text-muted)]">{label}</span>
        {icon && <span className="text-[var(--fs-text-muted)] shrink-0">{icon}</span>}
      </div>
      <div>
        <p className="text-[24px] font-semibold tracking-tight leading-tight text-[var(--fs-text)]">
          {value}
        </p>
        {helper && (
          <p className="mt-1 text-[12px] text-[var(--fs-text-muted)] leading-snug">{helper}</p>
        )}
      </div>
    </Card>
  );
};
