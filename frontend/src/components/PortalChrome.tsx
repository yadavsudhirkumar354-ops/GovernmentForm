import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Contrast,
  FileSearch,
  FileText,
  Globe2,
  Pause,
  Play,
  Search,
  X,
} from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  type AppView,
  type DocumentSessionRecord,
  type LanguageCode,
} from '../types/formsense';

export type FontSizePreset = 'small' | 'normal' | 'large';

const FULL_INDEPENDENCE_NOTICE =
  'FormSense is an independent assistance tool and is not affiliated with any government department. Always verify requirements on the official portal.';

export const TricolorStripe: React.FC = () => (
  <div aria-hidden="true" className="no-print grid h-[3px] w-full grid-cols-3 shrink-0">
    <div className="bg-[#FF9933]" />
    <div className="bg-[#FFFFFF]" />
    <div className="bg-[#138808]" />
  </div>
);

interface UtilityBarProps {
  compact?: boolean;
  selectedLanguage: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  translating?: boolean;
  fontSize: FontSizePreset;
  onChangeFontSize: (size: FontSizePreset) => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  onOpenAccessibility: () => void;
}

export const UtilityBar: React.FC<UtilityBarProps> = ({
  compact = false,
  selectedLanguage,
  onChangeLanguage,
  translating = false,
  fontSize,
  onChangeFontSize,
  highContrast,
  onToggleHighContrast,
  onOpenAccessibility,
}) => {
  const [langOpen, setLangOpen] = useState(false);
  const popRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const currentLang =
    SUPPORTED_LANGUAGES.find((l) => l.code === selectedLanguage) || SUPPORTED_LANGUAGES[0];

  return (
    <div
      className={`no-print w-full bg-[var(--fs-navy)] text-white px-3 sm:px-6 ${
        compact ? 'min-h-[32px] py-1' : 'min-h-[36px] py-1.5'
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-[12px]">
        {/* Left: Independence Notice */}
        <div className="flex items-center gap-2 min-w-0">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:rounded focus:bg-white focus:px-2 focus:py-0.5 focus:font-semibold focus:text-[#0B2A5B]"
          >
            Skip to main content
          </a>
          <p title={FULL_INDEPENDENCE_NOTICE} className="truncate text-white/90 leading-tight">
            <span className="hidden xl:inline">{FULL_INDEPENDENCE_NOTICE}</span>
            <span className="hidden sm:inline xl:hidden">
              Independent assistance tool · Not affiliated with any government department. Verify on official portals.
            </span>
            <span className="sm:hidden">Independent tool · Verify on official portals</span>
          </p>
        </div>

        {/* Right: Single Language Popover + Text Size A- A A+ + Contrast + Accessibility */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
          {/* Custom Language Popover (Single Source of Truth) */}
          <div className="relative" ref={popRef}>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={langOpen}
              aria-label={`Select language (current: ${currentLang.name})`}
              onClick={() => setLangOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[12px] font-medium text-white hover:bg-white/10 fs-transition cursor-pointer"
            >
              <Globe2 className="h-3.5 w-3.5 text-white/85" strokeWidth={1.5} />
              <span>{currentLang.native}</span>
              {translating && <span className="text-[10px] text-white/75">...</span>}
              <ChevronDown className="h-3 w-3 text-white/80" strokeWidth={1.5} />
            </button>

            {langOpen && (
              <div
                role="listbox"
                aria-label="Supported languages"
                className="absolute right-0 mt-1.5 w-52 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] py-1 text-[var(--fs-text)] shadow-sm z-50"
              >
                {SUPPORTED_LANGUAGES.map((l) => {
                  const selected = l.code === selectedLanguage;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onChangeLanguage(l.code);
                        setLangOpen(false);
                      }}
                      className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-[13px] fs-transition cursor-pointer ${
                        selected
                          ? 'bg-[var(--fs-primary-tint)] font-semibold text-[var(--fs-primary-tint-text)]'
                          : 'hover:bg-[var(--fs-surface-subtle)]'
                      }`}
                    >
                      <span>
                        {l.name}{' '}
                        <span className="text-[12px] text-[var(--fs-text-muted)]">({l.native})</span>
                      </span>
                      {selected && <Check className="h-3.5 w-3.5" strokeWidth={1.5} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <span aria-hidden="true" className="hidden sm:inline text-white/30">
            |
          </span>

          {/* Text-Size Controls A- A A+ (90% / 100% / 115%) */}
          <div role="group" aria-label="Text size" className="inline-flex items-center gap-0.5">
            {(
              [
                { id: 'small', label: 'A−', title: 'Smaller text (90%)' },
                { id: 'normal', label: 'A', title: 'Default text (100%)' },
                { id: 'large', label: 'A+', title: 'Larger text (115%)' },
              ] as const
            ).map((opt) => {
              const active = fontSize === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.title}
                  aria-label={opt.title}
                  aria-pressed={active}
                  onClick={() => onChangeFontSize(opt.id)}
                  className={`rounded px-1.5 py-0.5 text-[11px] font-semibold fs-transition cursor-pointer ${
                    active ? 'bg-white text-[#0B2A5B]' : 'text-white/85 hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* High Contrast Toggle */}
          <button
            type="button"
            aria-pressed={highContrast}
            aria-label="Toggle high contrast mode"
            title="Toggle high contrast mode"
            onClick={onToggleHighContrast}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[12px] font-medium fs-transition cursor-pointer ${
              highContrast ? 'bg-white text-[#0B2A5B]' : 'text-white/90 hover:bg-white/10'
            }`}
          >
            <Contrast className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span className="hidden md:inline">Contrast</span>
          </button>

          {/* Accessibility Link */}
          <button
            type="button"
            onClick={onOpenAccessibility}
            className="hidden sm:inline-flex items-center rounded px-1.5 py-0.5 text-[12px] text-white/90 hover:underline cursor-pointer"
          >
            Accessibility
          </button>
        </div>
      </div>
    </div>
  );
};

interface CommandSearchProps {
  history: DocumentSessionRecord[];
  activeSession: DocumentSessionRecord | null;
  onSelectView: (view: AppView) => void;
  onSelectSession: (id: string) => void;
  onStartDemo: () => void;
  placeholder?: string;
}

interface SearchHit {
  id: string;
  label: string;
  meta: string;
  kind: 'field' | 'document' | 'action';
  run: () => void;
}

export const CommandSearch: React.FC<CommandSearchProps> = ({
  history,
  activeSession,
  onSelectView,
  onSelectSession,
  onStartDemo,
  placeholder = 'Search fields, documents, schemes',
}) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const results = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    const hits: SearchHit[] = [];

    if (activeSession) {
      activeSession.analysis.fields.forEach((f) => {
        if (
          !q ||
          f.original_field.toLowerCase().includes(q) ||
          f.simple_explanation.toLowerCase().includes(q) ||
          f.kannada_explanation.toLowerCase().includes(q)
        ) {
          hits.push({
            id: `field_${f.id}`,
            label: f.original_field,
            meta: `Field · ${activeSession.analysis.form_title}`,
            kind: 'field',
            run: () => onSelectView('fields'),
          });
        }
      });

      activeSession.checklist.forEach((c) => {
        if (!q || c.name.toLowerCase().includes(q)) {
          hits.push({
            id: `chk_${c.id}`,
            label: c.name,
            meta: `Checklist (${c.requirement_type})`,
            kind: 'document',
            run: () => onSelectView('checklist'),
          });
        }
      });
    }

    history.forEach((doc) => {
      if (
        !q ||
        doc.analysis.form_title.toLowerCase().includes(q) ||
        doc.ocr.filename.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `doc_${doc.id}`,
          label: doc.analysis.form_title,
          meta: `Document · ${doc.ocr.filename}`,
          kind: 'document',
          run: () => {
            onSelectSession(doc.id);
            onSelectView('fields');
          },
        });
      }
    });

    const quickActions: SearchHit[] = [
      {
        id: 'act_upload',
        label: 'Upload & scan a government form',
        meta: 'PDF, JPG, PNG OCR',
        kind: 'action',
        run: () => onSelectView('upload'),
      },
      {
        id: 'act_demo',
        label: 'Open sample scholarship application',
        meta: 'Demo scheme · Merit-cum-Means',
        kind: 'action',
        run: onStartDemo,
      },
      {
        id: 'act_elig',
        label: 'Check scheme eligibility criteria',
        meta: 'Eligibility Checker',
        kind: 'action',
        run: () => onSelectView('eligibility'),
      },
      {
        id: 'act_chat',
        label: 'Ask FormSense Assistant',
        meta: 'Context-aware Q&A',
        kind: 'action',
        run: () => onSelectView('assistant'),
      },
      {
        id: 'act_pdf',
        label: 'Export PDF guidance report',
        meta: 'Progress & Reports',
        kind: 'action',
        run: () => onSelectView('tracker'),
      },
    ];

    quickActions.forEach((qa) => {
      if (!q || qa.label.toLowerCase().includes(q) || qa.meta.toLowerCase().includes(q)) {
        hits.push(qa);
      }
    });

    return hits.slice(0, 8);
  }, [query, history, activeSession, onSelectSession, onSelectView, onStartDemo]);

  return (
    <div ref={boxRef} className="relative w-full max-w-md">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fs-text-muted)]"
          strokeWidth={1.5}
        />
        <input
          type="search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
            if (e.key === 'Enter' && results[0]) {
              e.preventDefault();
              results[0].run();
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          aria-expanded={open}
          className="h-9 w-full rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface-subtle)] pl-9 pr-8 text-[13px] text-[var(--fs-text)] placeholder:text-[var(--fs-text-muted)] fs-transition"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--fs-text-muted)] hover:text-[var(--fs-text)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        )}
      </div>

      {open && (
        <div
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 mt-1.5 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] py-1 shadow-sm z-50 max-h-80 overflow-y-auto"
        >
          {results.length === 0 ? (
            <p className="px-3.5 py-3 text-[12px] text-[var(--fs-text-muted)]">
              No matching fields, documents, or actions found.
            </p>
          ) : (
            results.map((hit) => (
              <button
                key={hit.id}
                type="button"
                role="option"
                onClick={() => {
                  hit.run();
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left hover:bg-[var(--fs-primary-tint)] fs-transition cursor-pointer"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {hit.kind === 'field' ? (
                    <FileSearch className="h-3.5 w-3.5 shrink-0 text-[var(--fs-primary)]" strokeWidth={1.5} />
                  ) : (
                    <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--fs-text-muted)]" strokeWidth={1.5} />
                  )}
                  <span className="truncate text-[13px] font-medium text-[var(--fs-text)]">
                    {hit.label}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] text-[var(--fs-text-muted)]">
                  {hit.meta}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

const TICKER_NOTICES = [
  'Verify OCR text against your original form before submitting.',
  'FormSense is an independent guidance tool and never submits government applications automatically.',
  'Switch between 9 Indian languages in the top bar while preserving key official terms.',
  'Uploaded forms are validated for security and are never used for AI model training.',
];

export const InfoTickerStrip: React.FC = () => {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const id = window.setInterval(() => {
      setIdx((i) => (i + 1) % TICKER_NOTICES.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [paused, reducedMotion]);

  return (
    <div className="no-print w-full border-b border-[var(--fs-border)] bg-[var(--fs-soft-blue)] px-3 sm:px-6 min-h-[36px] flex items-center">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 py-1">
        <div className="flex items-center gap-2 min-w-0 text-[12px] sm:text-[13px]">
          <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide bg-[var(--fs-navy)] text-white shrink-0">
            Notice
          </span>
          <p className="truncate text-[var(--fs-primary-tint-text)] font-medium">
            {TICKER_NOTICES[idx]}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          disabled={reducedMotion}
          aria-label={paused || reducedMotion ? 'Play notices' : 'Pause notices'}
          title={
            reducedMotion
              ? 'Static notice (reduced motion enabled)'
              : paused
              ? 'Play notices'
              : 'Pause notices'
          }
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[var(--fs-border)] bg-[var(--fs-surface)] text-[var(--fs-text-muted)] hover:text-[var(--fs-text)] cursor-pointer disabled:opacity-50"
        >
          {paused || reducedMotion ? (
            <Play className="h-3 w-3" strokeWidth={1.5} />
          ) : (
            <Pause className="h-3 w-3" strokeWidth={1.5} />
          )}
        </button>
      </div>
    </div>
  );
};
