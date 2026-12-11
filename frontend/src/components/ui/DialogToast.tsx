import React from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';

export interface ToastProps {
  message: string | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, onDismiss }) => {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-4 py-2.5 text-[13px] font-medium text-[var(--fs-text)] shadow-sm"
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="rounded p-1 text-[var(--fs-text-muted)] hover:bg-[var(--fs-surface-subtle)] hover:text-[var(--fs-text)] cursor-pointer"
      >
        <X className="h-3.5 w-3.5" strokeWidth={1.5} />
      </button>
    </div>
  );
};

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 space-y-4">
        <div>
          <h2 id="confirm-dialog-title" className="text-[16px] font-semibold text-[var(--fs-text)]">
            {title}
          </h2>
          <p className="mt-1.5 text-[13px] text-[var(--fs-text-muted)] leading-relaxed">
            {description}
          </p>
        </div>
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} size="sm" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};
