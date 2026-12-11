import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  Globe2,
  Info,
  Loader2,
  Search,
  Sparkles,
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

interface FieldExplorerViewProps {
  analysis: AnalyzeDocumentResponse | null;
  selectedLanguage: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => Promise<void>;
  translating: boolean;
  bookmarkedIds: string[];
  onToggleBookmark: (fieldId: string) => void;
  onGoToUpload: () => void;
}

export const FieldExplorerView: React.FC<FieldExplorerViewProps> = ({
  analysis,
  selectedLanguage,
  onChangeLanguage,
  translating,
  bookmarkedIds,
  onToggleBookmark,
  onGoToUpload,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'mandatory' | 'optional' | 'bookmarked'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [deepFieldId, setDeepFieldId] = useState<string | null>(null);
  const [deepNotes, setDeepNotes] = useState<Record<string, { text: string; error?: string }>>({});

  const handleExplainDeeper = async (f: FormFieldExplanation) => {
    if (!analysis) return;
    setDeepFieldId(f.id);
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
          text: `${res.simple_explanation}\n\nಕನ್ನಡ: ${res.kannada_explanation}\n\nTip: ${res.instructions}`,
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

  const handleCopy = async (f: FormFieldExplanation) => {
    const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === selectedLanguage);
    const payload = [
      `Field: ${f.original_field} (${f.mandatory_status})`,
      `Simple English: ${f.simple_explanation}`,
      `Kannada: ${f.kannada_explanation}`,
      selectedLanguage !== 'en' && selectedLanguage !== 'kn'
        ? `${langObj?.name}: ${f.selected_language_explanation}`
        : null,
      `Example: ${f.example}`,
      `Instructions: ${f.instructions}`,
      `Mistakes to Avoid: ${f.common_mistakes}`,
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
      `FormSense Translated Field Guide (${langObj?.name || selectedLanguage})`,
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
          `   Avoid: ${f.common_mistakes}\n`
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
      <div className="fs-card rounded-3xl p-10 text-center">
        <Info className="mx-auto h-10 w-10 text-blue-500" />
        <h2 className="mt-3 text-lg font-extrabold">No Analyzed Form Yet</h2>
        <p className="mt-1 text-sm text-[var(--fs-text-muted)]">
          Upload a form or load the Demo Scholarship Form first to explore field-by-field explanations.
        </p>
        <button
          onClick={onGoToUpload}
          className="mt-4 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
        >
          Go to Upload &amp; OCR
        </button>
      </div>
    );
  }

  const langInfo = SUPPORTED_LANGUAGES.find((l) => l.code === selectedLanguage);

  return (
    <div className="space-y-6">
      {/* Header & Language Switcher */}
      <div className="fs-glass rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold">{analysis.form_title}</h1>
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
              Mode: {analysis.analysis_mode.replace('_', ' ')}
            </span>
          </div>
          <p className="mt-1 text-sm text-[var(--fs-text-muted)]">{analysis.summary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Primary Kannada & English Quick Toggle */}
          <div className="inline-flex rounded-xl fs-card p-1 gap-1">
            <button
              onClick={() => void onChangeLanguage('kn')}
              disabled={translating}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                selectedLanguage === 'kn'
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                  : 'text-[var(--fs-text-muted)] hover:text-[var(--fs-text)]'
              }`}
            >
              ಕನ್ನಡ
            </button>
            <button
              onClick={() => void onChangeLanguage('en')}
              disabled={translating}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                selectedLanguage === 'en'
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                  : 'text-[var(--fs-text-muted)] hover:text-[var(--fs-text)]'
              }`}
            >
              English
            </button>
          </div>
          <div className="flex items-center gap-2 rounded-xl fs-card px-3 py-2">
            <Globe2 className="h-4 w-4 text-purple-600" />
            <select
              aria-label="Translate explanations to language"
              value={selectedLanguage}
              disabled={translating}
              onChange={(e) => void onChangeLanguage(e.target.value as LanguageCode)}
              className="bg-transparent text-xs sm:text-sm font-bold focus:outline-none cursor-pointer"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="text-slate-900">
                  {l.name} ({l.native})
                </option>
              ))}
            </select>
            {translating && <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />}
          </div>
          <button
            onClick={handleDownloadTranslations}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Download Explanations
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fs-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search fields, Kannada, or explanations..."
            className="w-full rounded-xl fs-card pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: `All (${analysis.fields.length})` },
            {
              id: 'mandatory',
              label: `Mandatory (${analysis.fields.filter((f) => f.mandatory_status === 'mandatory').length})`,
            },
            {
              id: 'optional',
              label: `Optional (${analysis.fields.filter((f) => f.mandatory_status === 'optional').length})`,
            },
            { id: 'bookmarked', label: `Bookmarked (${bookmarkedIds.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                filter === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'fs-card text-[var(--fs-text-muted)] hover:text-[var(--fs-text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Field Cards */}
      <div className="space-y-4">
        {filteredFields.map((f, index) => {
          const isBookmarked = bookmarkedIds.includes(f.id);
          const isSpeaking = speakingId === f.id;
          const badgeStyle =
            f.mandatory_status === 'mandatory'
              ? 'bg-rose-100 text-rose-700 border-rose-200'
              : f.mandatory_status === 'optional'
              ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
              : 'bg-slate-100 text-slate-700 border-slate-200';

          return (
            <article key={f.id} className="fs-card rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold text-blue-600">FIELD {index + 1}</span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeStyle}`}>
                      {f.mandatory_status === 'mandatory'
                        ? 'Mandatory (indicated by form)'
                        : f.mandatory_status === 'optional'
                        ? 'Optional / Conditional'
                        : 'Requirement not specified'}
                    </span>
                    {f.preserved_term && (
                      <span className="rounded-full bg-purple-50 dark:bg-purple-950/50 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700 dark:text-purple-300">
                        Term: {f.preserved_term}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-lg font-extrabold">{f.original_field}</h2>
                  <p className="text-xs text-[var(--fs-text-muted)]">{f.section}</p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => void handleExplainDeeper(f)}
                    disabled={deepFieldId === f.id}
                    title="Explain this field in more detail"
                    className="inline-flex items-center gap-1 rounded-xl border border-purple-300/70 bg-purple-50/70 dark:bg-purple-950/30 px-2.5 py-1.5 text-[11px] font-bold text-purple-700 dark:text-purple-300 hover:bg-purple-100 cursor-pointer disabled:opacity-50"
                  >
                    {deepFieldId === f.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    Explain Field
                  </button>
                  <button
                    onClick={() => handleSpeak(f)}
                    title={isSpeaking ? 'Stop reading' : 'Listen to explanation (Text-to-Speech)'}
                    className="rounded-xl border border-[var(--fs-border)] p-2 hover:bg-blue-500/10 cursor-pointer"
                  >
                    {isSpeaking ? <VolumeX className="h-4 w-4 text-rose-500" /> : <Volume2 className="h-4 w-4 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => void handleCopy(f)}
                    title="Copy explanation"
                    className="rounded-xl border border-[var(--fs-border)] p-2 hover:bg-blue-500/10 cursor-pointer"
                  >
                    {copiedId === f.id ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4 text-[var(--fs-text-muted)]" />
                    )}
                  </button>
                  <button
                    onClick={() => onToggleBookmark(f.id)}
                    title="Bookmark field"
                    className="rounded-xl border border-[var(--fs-border)] p-2 hover:bg-purple-500/10 cursor-pointer"
                  >
                    {isBookmarked ? (
                      <BookmarkCheck className="h-4 w-4 text-purple-600" />
                    ) : (
                      <Bookmark className="h-4 w-4 text-[var(--fs-text-muted)]" />
                    )}
                  </button>
                </div>
              </div>

              {/* Explanations Grid */}
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/60 p-3.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                    Simple English Explanation
                  </p>
                  <p className="mt-1 text-sm leading-relaxed">{f.simple_explanation}</p>
                </div>

                <div className="rounded-xl bg-purple-50/80 dark:bg-purple-950/30 border border-purple-200/60 p-3.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                    Kannada (ಕನ್ನಡ) Explanation
                  </p>
                  <p className="mt-1 text-sm leading-relaxed font-medium">{f.kannada_explanation}</p>
                </div>
              </div>

              {selectedLanguage !== 'en' && selectedLanguage !== 'kn' && (
                <div className="rounded-xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200/70 p-3.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    {langInfo?.name} ({langInfo?.native}) Translation
                  </p>
                  <p className="mt-1 text-sm leading-relaxed font-medium">
                    {f.selected_language_explanation}
                  </p>
                </div>
              )}

              {deepNotes[f.id] && (
                <div
                  className={`rounded-xl border p-3.5 text-xs ${
                    deepNotes[f.id].error
                      ? 'border-rose-300 bg-rose-50 text-rose-800'
                      : 'border-indigo-200 bg-indigo-50/70 dark:bg-indigo-950/30'
                  }`}
                >
                  {deepNotes[f.id].error ? (
                    <div className="flex items-center justify-between gap-2">
                      <span>{deepNotes[f.id].error}</span>
                      <button
                        onClick={() => void handleExplainDeeper(f)}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap leading-relaxed">{deepNotes[f.id].text}</p>
                  )}
                </div>
              )}

              {/* Example, Instructions, Mistakes */}
              <div className="grid gap-3 md:grid-cols-3 text-xs">
                <div className="rounded-xl border border-[var(--fs-border)] p-3">
                  <p className="font-extrabold text-emerald-700 dark:text-emerald-400">Example Entry</p>
                  <p className="mt-1 text-[var(--fs-text-muted)] leading-relaxed">{f.example}</p>
                </div>
                <div className="rounded-xl border border-[var(--fs-border)] p-3">
                  <p className="font-extrabold text-blue-700 dark:text-blue-400">Helpful Instructions</p>
                  <p className="mt-1 text-[var(--fs-text-muted)] leading-relaxed">{f.instructions}</p>
                </div>
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 dark:bg-amber-950/20 p-3">
                  <p className="flex items-center gap-1 font-extrabold text-amber-800 dark:text-amber-300">
                    <AlertCircle className="h-3.5 w-3.5" /> Mistakes to Avoid
                  </p>
                  <p className="mt-1 text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
                    {f.common_mistakes}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
