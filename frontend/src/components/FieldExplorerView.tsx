import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  FileSearch,
  RefreshCw,
  Search,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { explainSingleField } from '../lib/api';
import {
  SUPPORTED_LANGUAGES,
  type AnalyzeDocumentResponse,
  type FormFieldExplanation,
  type LanguageCode,
} from '../types/formsense';
import { Badge, Button, Card, EmptyState, Tabs } from './ui';

interface FieldExplorerViewProps {
  analysis: AnalyzeDocumentResponse | null;
  selectedLanguage: LanguageCode;
  translating: boolean;
  bookmarkedIds: string[];
  onToggleBookmark: (fieldId: string) => void;
  onGoToUpload: () => void;
}

export const FieldExplorerView: React.FC<FieldExplorerViewProps> = ({
  analysis,
  selectedLanguage,
  translating,
  bookmarkedIds,
  onToggleBookmark,
  onGoToUpload,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'mandatory' | 'optional' | 'bookmarked'>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [deepFieldId, setDeepFieldId] = useState<string | null>(null);
  const [deepNotes, setDeepNotes] = useState<Record<string, { text: string; error?: string }>>({});

  React.useEffect(() => {
    if (analysis && analysis.fields.length > 0) {
      const initial: Record<string, boolean> = {};
      analysis.fields.slice(0, 3).forEach((f) => {
        initial[f.id] = true;
      });
      setExpandedIds(initial);
    }
  }, [analysis?.document_id]);

  const filteredFields = useMemo(() => {
    if (!analysis) return [];
    return analysis.fields.filter((f) => {
      if (filter === 'mandatory' && f.mandatory_status !== 'mandatory') return false;
      if (filter === 'optional' && f.mandatory_status !== 'optional') return false;
      if (filter === 'bookmarked' && !bookmarkedIds.includes(f.id)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          f.original_field.toLowerCase().includes(q) ||
          f.simple_explanation.toLowerCase().includes(q) ||
          f.selected_language_explanation.toLowerCase().includes(q) ||
          f.kannada_explanation.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [analysis, filter, search, bookmarkedIds]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = (open: boolean) => {
    if (!analysis) return;
    const next: Record<string, boolean> = {};
    analysis.fields.forEach((f) => {
      next[f.id] = open;
    });
    setExpandedIds(next);
  };

  const handleExplainDeeper = async (f: FormFieldExplanation) => {
    if (!analysis) return;
    setDeepFieldId(f.id);
    setExpandedIds((prev) => ({ ...prev, [f.id]: true }));
    try {
      const res = await explainSingleField({
        field_name: f.original_field,
        document_context: `${analysis.form_title}\n${analysis.summary}\n${f.source_excerpt || ''}`,
        target_language: selectedLanguage,
        is_demo: analysis.analysis_mode === 'demo',
      });
      setDeepNotes((prev) => ({
        ...prev,
        [f.id]: {
          text: `${res.simple_explanation}\n\nಕನ್ನಡ: ${res.kannada_explanation}\n\nGuidance: ${res.instructions}`,
        },
      }));
    } catch (err) {
      setDeepNotes((prev) => ({
        ...prev,
        [f.id]: {
          text: '',
          error: err instanceof Error ? err.message : 'Failed to explain field.',
        },
      }));
    } finally {
      setDeepFieldId(null);
    }
  };

  const handleCopy = async (f: FormFieldExplanation) => {
    const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === selectedLanguage);
    const payload = [
      `Field: ${f.original_field} (${f.mandatory_status})`,
      `English: ${f.simple_explanation}`,
      `Kannada: ${f.kannada_explanation}`,
      selectedLanguage !== 'en' && selectedLanguage !== 'kn'
        ? `${langObj?.name}: ${f.selected_language_explanation}`
        : null,
      `Example: ${f.example}`,
      `Instructions: ${f.instructions}`,
      `Common mistakes: ${f.common_mistakes}`,
    ]
      .filter(Boolean)
      .join('\n');
    await navigator.clipboard.writeText(payload);
    setCopiedId(f.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSpeak = (f: FormFieldExplanation) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (speakingId === f.id) {
      setSpeakingId(null);
      return;
    }
    const textToSpeak =
      selectedLanguage === 'en'
        ? `${f.original_field}. ${f.simple_explanation}. Example: ${f.example}`
        : `${f.selected_language_explanation}. ${f.simple_explanation}`;
    const utter = new SpeechSynthesisUtterance(textToSpeak);
    const localeMap: Record<LanguageCode, string> = {
      en: 'en-IN',
      kn: 'kn-IN',
      hi: 'hi-IN',
      ta: 'ta-IN',
      te: 'te-IN',
      ml: 'ml-IN',
      mr: 'mr-IN',
      bn: 'bn-IN',
      gu: 'gu-IN',
    };
    utter.lang = localeMap[selectedLanguage];
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(f.id);
    window.speechSynthesis.speak(utter);
  };

  const handleDownloadTranslations = () => {
    if (!analysis) return;
    const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === selectedLanguage);
    const lines = [
      `FormSense Field Guide (${langObj?.name || selectedLanguage})`,
      `Document: ${analysis.filename}`,
      `Form Title: ${analysis.form_title}`,
      `Summary: ${analysis.summary}`,
      '',
      ...analysis.fields.map(
        (f, i) =>
          `${i + 1}. ${f.original_field} [${f.mandatory_status.toUpperCase()}]\n` +
          `   English: ${f.simple_explanation}\n` +
          `   Kannada: ${f.kannada_explanation}\n` +
          `   ${langObj?.name || 'Selected'}: ${f.selected_language_explanation}\n` +
          `   Example: ${f.example}\n` +
          `   Instructions: ${f.instructions}\n` +
          `   Common mistakes: ${f.common_mistakes}\n`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FormSense_${selectedLanguage}_${analysis.filename.replace(/\W+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!analysis) {
    return (
      <EmptyState
        icon={<FileSearch className="h-5 w-5" strokeWidth={1.5} />}
        title="No analyzed form yet"
        description="Upload a document or try the sample application first to inspect field-by-field explanations."
        action={
          <Button variant="primary" size="sm" onClick={onGoToUpload}>
            Go to Upload Documents
          </Button>
        }
      />
    );
  }

  const langInfo = SUPPORTED_LANGUAGES.find((l) => l.code === selectedLanguage);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] font-semibold tracking-tight text-[var(--fs-text)]">
              Field Explorer
            </h1>
            <Badge variant="info">
              {langInfo?.name} ({langInfo?.native})
            </Badge>
            {translating && <Badge variant="neutral">Translating...</Badge>}
          </div>
          <p className="mt-1 text-[14px] text-[var(--fs-text-muted)]">
            <span className="font-medium text-[var(--fs-text)]">{analysis.form_title}</span> —{' '}
            {analysis.summary}
          </p>
          <p className="mt-1 text-[11px] text-[var(--fs-text-muted)]">
            Source: {analysis.filename} · Analysis mode: {analysis.analysis_mode.replace('_', ' ')}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          icon={<Download className="h-3.5 w-3.5" strokeWidth={1.5} />}
          onClick={handleDownloadTranslations}
          className="shrink-0"
        >
          Export text guide
        </Button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fs-text-muted)]"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search fields, Kannada, or instructions..."
            aria-label="Search form fields"
            className="h-9 w-full rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] pl-9 pr-3 text-[13px] text-[var(--fs-text)] placeholder:text-[var(--fs-text-muted)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            ariaLabel="Filter form fields"
            active={filter}
            onChange={setFilter}
            tabs={[
              { id: 'all', label: 'All', count: analysis.fields.length },
              {
                id: 'mandatory',
                label: 'Required',
                count: analysis.fields.filter((f) => f.mandatory_status === 'mandatory').length,
              },
              {
                id: 'optional',
                label: 'Optional',
                count: analysis.fields.filter((f) => f.mandatory_status === 'optional').length,
              },
              { id: 'bookmarked', label: 'Bookmarked', count: bookmarkedIds.length },
            ]}
          />
          <Button variant="ghost" size="sm" onClick={() => expandAll(true)}>
            Expand all
          </Button>
          <Button variant="ghost" size="sm" onClick={() => expandAll(false)}>
            Collapse all
          </Button>
        </div>
      </div>

      {/* Expandable Field List */}
      {filteredFields.length === 0 ? (
        <EmptyState
          title="No matching fields"
          description="Try clearing your search filter or switching tabs."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch('');
                setFilter('all');
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="divide-y divide-[var(--fs-border)] rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)]">
          {filteredFields.map((f, index) => {
            const isExpanded = Boolean(expandedIds[f.id]);
            const isBookmarked = bookmarkedIds.includes(f.id);
            const isSpeaking = speakingId === f.id;

            const statusBadge =
              f.mandatory_status === 'mandatory' ? (
                <Badge variant="danger">Required</Badge>
              ) : f.mandatory_status === 'optional' ? (
                <Badge variant="success">Optional</Badge>
              ) : (
                <Badge variant="neutral">Not specified</Badge>
              );

            return (
              <div key={f.id} className="p-4 sm:px-5">
                {/* Accordion Header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpand(f.id)}
                    className="flex flex-1 items-start gap-2.5 text-left min-w-[220px] cursor-pointer"
                  >
                    <span className="mt-0.5 text-[var(--fs-text-muted)] shrink-0">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4" strokeWidth={1.5} />
                      ) : (
                        <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                      )}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[12px] tabular-nums font-medium text-[var(--fs-text-muted)]">
                          #{index + 1}
                        </span>
                        <span className="text-[15px] font-semibold text-[var(--fs-text)]">
                          {f.original_field}
                        </span>
                        {statusBadge}
                        {f.preserved_term && (
                          <Badge variant="neutral">Term: {f.preserved_term}</Badge>
                        )}
                      </div>
                      <p className="text-[13px] text-[var(--fs-text-muted)] line-clamp-1">
                        {f.simple_explanation}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={deepFieldId === f.id}
                      onClick={() => void handleExplainDeeper(f)}
                    >
                      Explain field
                    </Button>
                    <button
                      type="button"
                      onClick={() => handleSpeak(f)}
                      title={isSpeaking ? 'Stop reading' : 'Listen to explanation'}
                      aria-label={isSpeaking ? 'Stop speech' : `Listen to ${f.original_field}`}
                      className="rounded-lg border border-[var(--fs-border)] p-1.5 text-[var(--fs-text-muted)] hover:text-[var(--fs-text)] hover:bg-[var(--fs-surface-subtle)] cursor-pointer"
                    >
                      {isSpeaking ? (
                        <VolumeX className="h-4 w-4 text-[var(--fs-danger-text)]" strokeWidth={1.5} />
                      ) : (
                        <Volume2 className="h-4 w-4" strokeWidth={1.5} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopy(f)}
                      title="Copy explanation"
                      aria-label={`Copy explanation for ${f.original_field}`}
                      className="rounded-lg border border-[var(--fs-border)] p-1.5 text-[var(--fs-text-muted)] hover:text-[var(--fs-text)] hover:bg-[var(--fs-surface-subtle)] cursor-pointer"
                    >
                      {copiedId === f.id ? (
                        <Check className="h-4 w-4 text-[var(--fs-success-text)]" strokeWidth={1.5} />
                      ) : (
                        <Copy className="h-4 w-4" strokeWidth={1.5} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(f.id)}
                      title={isBookmarked ? 'Remove bookmark' : 'Bookmark field'}
                      aria-label={`Bookmark ${f.original_field}`}
                      className="rounded-lg border border-[var(--fs-border)] p-1.5 text-[var(--fs-text-muted)] hover:text-[var(--fs-primary)] hover:bg-[var(--fs-surface-subtle)] cursor-pointer"
                    >
                      {isBookmarked ? (
                        <BookmarkCheck className="h-4 w-4 text-[var(--fs-primary)]" strokeWidth={1.5} />
                      ) : (
                        <Bookmark className="h-4 w-4" strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className="mt-4 pl-6.5 space-y-3">
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fs-text-muted)]">
                          Plain English
                        </p>
                        <p className="mt-1 text-[13px] text-[var(--fs-text)] leading-relaxed">
                          {f.simple_explanation}
                        </p>
                      </div>

                      <div className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-primary-tint)] p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fs-primary-tint-text)]">
                          Kannada (ಕನ್ನಡ)
                        </p>
                        <p className="mt-1 text-[13px] text-[var(--fs-text)] leading-relaxed">
                          {f.kannada_explanation}
                        </p>
                      </div>
                    </div>

                    {selectedLanguage !== 'en' && selectedLanguage !== 'kn' && (
                      <div className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fs-text-muted)]">
                          {langInfo?.name} ({langInfo?.native})
                        </p>
                        <p className="mt-1 text-[13px] text-[var(--fs-text)] leading-relaxed">
                          {f.selected_language_explanation}
                        </p>
                      </div>
                    )}

                    <div className="grid gap-3 md:grid-cols-3 text-[13px]">
                      <div className="rounded-lg border border-[var(--fs-border)] p-3">
                        <p className="text-[12px] font-semibold text-[var(--fs-text)]">
                          Example entry
                        </p>
                        <p className="mt-1 text-[var(--fs-text-muted)] leading-relaxed">
                          {f.example}
                        </p>
                      </div>
                      <div className="rounded-lg border border-[var(--fs-border)] p-3">
                        <p className="text-[12px] font-semibold text-[var(--fs-text)]">
                          Instructions
                        </p>
                        <p className="mt-1 text-[var(--fs-text-muted)] leading-relaxed">
                          {f.instructions}
                        </p>
                      </div>
                      <div className="rounded-lg border border-[var(--fs-warn-border)] bg-[var(--fs-warn-bg)] p-3">
                        <p className="text-[12px] font-semibold text-[var(--fs-warn-text)]">
                          Common mistakes
                        </p>
                        <p className="mt-1 text-[var(--fs-warn-text)] leading-relaxed">
                          {f.common_mistakes}
                        </p>
                      </div>
                    </div>

                    {deepNotes[f.id] && (
                      <Card
                        padding="sm"
                        className={
                          deepNotes[f.id].error
                            ? 'border-[var(--fs-danger-border)] bg-[var(--fs-danger-bg)] text-[var(--fs-danger-text)]'
                            : 'bg-[var(--fs-surface-subtle)]'
                        }
                      >
                        {deepNotes[f.id].error ? (
                          <div className="flex items-center justify-between gap-2 text-[13px]">
                            <span>{deepNotes[f.id].error}</span>
                            <Button
                              variant="danger"
                              size="sm"
                              icon={<RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />}
                              onClick={() => void handleExplainDeeper(f)}
                            >
                              Retry
                            </Button>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--fs-text)]">
                            {deepNotes[f.id].text}
                          </p>
                        )}
                      </Card>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
