import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium fs-transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap';

  const sizes = {
    sm: 'h-8 px-3 text-[13px]',
    md: 'h-9 px-3.5 text-[14px]',
  }[size];

  const variants = {
    primary:
      'bg-[var(--fs-primary)] text-white hover:bg-[var(--fs-primary-strong)] border border-transparent',
    secondary:
      'bg-[var(--fs-surface)] text-[var(--fs-text)] border border-[var(--fs-border-strong)] hover:bg-[var(--fs-surface-subtle)]',
    ghost:
      'bg-transparent text-[var(--fs-text-muted)] border border-transparent hover:bg-[var(--fs-surface-subtle)] hover:text-[var(--fs-text)]',
    danger:
      'bg-[var(--fs-danger-bg)] text-[var(--fs-danger-text)] border border-[var(--fs-danger-border)] hover:opacity-90',
  }[variant];

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${base} ${sizes} ${variants} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin shrink-0" strokeWidth={1.5} /> : icon}
      {children}
    </button>
  );
};
