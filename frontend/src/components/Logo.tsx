import React from 'react';

interface LogoProps {
  compact?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 shadow-lg shadow-blue-600/25">
        <svg
          viewBox="0 0 32 32"
          className="h-6 w-6 text-white"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M8 5.5C8 4.67157 8.67157 4 9.5 4H19.1716C19.5694 4 19.9509 4.15804 20.2322 4.43934L24.5607 8.76777C24.842 9.04907 25 9.4306 25 9.82843V26.5C25 27.3284 24.3284 28 23.5 28H9.5C8.67157 28 8 27.3284 8 26.5V5.5Z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path d="M12 13H21M12 17.5H19M12 22H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="22.5" cy="22.5" r="4.5" fill="#A855F7" stroke="white" strokeWidth="1.5" />
          <path d="M21 22.5L22 23.5L24.2 21.3" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {!compact && (
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
              FormSense
            </span>
            <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-700">
              AI
            </span>
          </div>
          <p className="text-[11px] font-medium text-[var(--fs-text-muted)] leading-none">
            Understand Forms. Apply with Confidence.
          </p>
        </div>
      )}
    </div>
  );
};
