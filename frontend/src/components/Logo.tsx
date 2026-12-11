import React from 'react';

interface LogoProps {
  collapsed?: boolean;
  hideTagline?: boolean;
}

/** Original FormSense geometric document-with-check glyph in deep navy (#0B2A5B). */
export const Logo: React.FC<LogoProps> = ({ collapsed = false, hideTagline = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none min-w-0">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0B2A5B] text-white border border-white/10">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M6.5 3.5h7.586a1.5 1.5 0 0 1 1.06.44l3.414 3.414a1.5 1.5 0 0 1 .44 1.06V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19V5A1.5 1.5 0 0 1 6.5 3.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M8.5 9.5h7M8.5 13h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="m13.2 16.2 1.6 1.6 3.2-3.3"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <span className="block truncate text-[16px] font-semibold tracking-tight text-[var(--fs-text)] leading-tight">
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

/** Subtle decorative 24-spoke wheel motif (never used as logo). */
export const DecorativeWheelMotif: React.FC<{ className?: string }> = ({
  className = 'h-8 w-8 text-white/25',
}) => {
  const spokes = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="24" cy="24" r="3.5" stroke="currentColor" strokeWidth="1.4" />
      {spokes.map((deg) => (
        <line
          key={deg}
          x1="24"
          y1="20.5"
          x2="24"
          y2="4"
          stroke="currentColor"
          strokeWidth="0.9"
          transform={`rotate(${deg} 24 24)`}
        />
      ))}
    </svg>
  );
};
