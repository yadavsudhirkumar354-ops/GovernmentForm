import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
}

export const Input: React.FC<InputProps> = ({ label, hint, id, className = '', ...props }) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={inputId} className="block text-[13px] font-medium text-[var(--fs-text)]">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`h-9 w-full rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-3 text-[14px] text-[var(--fs-text)] placeholder:text-[var(--fs-text-muted)] fs-transition ${className}`}
        {...props}
      />
      {hint && <p className="text-[12px] text-[var(--fs-text-muted)]">{hint}</p>}
    </div>
  );
};

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

export const Select: React.FC<SelectProps> = ({ label, id, className = '', children, ...props }) => {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={selectId} className="block text-[13px] font-medium text-[var(--fs-text)]">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`h-9 w-full rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-2.5 text-[13px] font-medium text-[var(--fs-text)] fs-transition cursor-pointer ${className}`}
        {...props}
      >
        {children}
      </select>
    </div>
  );
};

export interface TabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export interface TabsProps<T extends string> {
  tabs: TabOption<T>[];
  active: T;
  onChange: (id: T) => void;
  ariaLabel?: string;
}

export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
  ariaLabel = 'Filter options',
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-1"
    >
      {tabs.map((tab) => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-medium fs-transition cursor-pointer ${
              isActive
                ? 'bg-[var(--fs-surface)] text-[var(--fs-text)] border border-[var(--fs-border)]'
                : 'text-[var(--fs-text-muted)] border border-transparent hover:text-[var(--fs-text)]'
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span className="text-[11px] tabular-nums text-[var(--fs-text-muted)]">
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
