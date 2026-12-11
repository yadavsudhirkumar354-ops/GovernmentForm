import React from 'react';
import { Skeleton } from './Feedback';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  render: (row: T) => React.ReactNode;
  mobileHide?: boolean;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  emptyState?: React.ReactNode;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyState,
  onRowClick,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="space-y-2.5">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (rows.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <>
      {/* Desktop / Tablet Table */}
      <div className="hidden md:block overflow-x-auto rounded-lg border border-[var(--fs-border)]">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-[var(--fs-border)] bg-[var(--fs-surface-subtle)]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-3.5 py-2.5 text-[12px] font-medium text-[var(--fs-text-muted)] ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--fs-border)] bg-[var(--fs-surface)]">
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`fs-transition ${
                  onRowClick ? 'hover:bg-[var(--fs-primary-tint)] cursor-pointer' : 'hover:bg-[var(--fs-surface-subtle)]'
                }`}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-3.5 py-3 align-middle ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Rows */}
      <div className="md:hidden divide-y divide-[var(--fs-border)] rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)]">
        {rows.map((row) => (
          <div key={rowKey(row)} className="p-3.5 space-y-2">
            {columns
              .filter((c) => !c.mobileHide)
              .map((col) => (
                <div key={col.key} className="flex items-start justify-between gap-3 text-[13px]">
                  <span className="text-[12px] font-medium text-[var(--fs-text-muted)] shrink-0">
                    {col.header}
                  </span>
                  <div className="text-right min-w-0">{col.render(row)}</div>
                </div>
              ))}
          </div>
        ))}
      </div>
    </>
  );
}
