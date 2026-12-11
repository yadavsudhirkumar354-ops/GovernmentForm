import React from 'react';

interface LogoProps {
  collapsed?: boolean;
  hideTagline?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ collapsed = false, hideTagline = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none min-w-0">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--fs-primary-strong)] text-white">
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M6 3.75A1.75 1.75 0 0 1 7.75 2h6.69c.464 0 .91.184 1.238.513l3.81 3.81c.328.328.512.773.512 1.237v12.69A1.75 1.75 0 0 1 18.25 22H7.75A1.75 1.75 0 0 1 6 20.25V3.75Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path
            d="M9.5 10.5h5M9.5 14h5M9.5 17.5h3.2"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <span className="block truncate text-[15px] font-semibold tracking-tight text-[var(--fs-text)] leading-tight">
            FormSense
          </span>
          {!hideTagline && (
            <p className="truncate text-[11px] text-[var(--fs-text-muted)] leading-tight mt-0.5">
              Understand Forms. Apply with Confidence.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
