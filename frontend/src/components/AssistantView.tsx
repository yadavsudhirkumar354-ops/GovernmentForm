import React, { useState } from 'react';
import {
  AlertTriangle,
  FileText,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
  User,
} from 'lucide-react';
import { askAssistant } from '../lib/api';
import {
  SUPPORTED_LANGUAGES,
  type AnalyzeDocumentResponse,
  type ChatMessage,
  type ChecklistDocumentItem,
  type LanguageCode,
  type OcrExtractionResponse,
} from '../types/formsense';
import { Badge, Button, Card, EmptyState, Select } from './ui';

interface AssistantViewProps {
  ocr: OcrExtractionResponse | null;
  analysis: AnalyzeDocumentResponse | null;
  checklist: ChecklistDocumentItem[];
  selectedLanguage: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onGoToUpload: () => void;
}

const SUGGESTED_QUESTIONS = [
  'What does this field mean?',
  'Which documents do I need?',
  'Explain this in Kannada.',
  'What is an income certificate?',
  'Why is this information required?',
  'How do I complete this section?',
];

export const AssistantView: React.FC<AssistantViewProps> = ({
  ocr,
  analysis,
  checklist,
  selectedLanguage,
  onChangeLanguage,
  onGoToUpload,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Ask any question about your uploaded form, required documents, or Kannada/English explanations.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatError, setChatError] = useState<{ msg: string; question: string } | null>(null);

  if (!ocr || !analysis) {
    return (
      <EmptyState
        icon={<MessageSquare className="h-5 w-5" strokeWidth={1.5} />}
        title="No document loaded"
        description="Upload an application form or load the sample application so FormSense Assistant can answer questions using its extracted content."
        action={
          <Button variant="primary" size="sm" onClick={onGoToUpload}>
            Go to Upload Documents
          </Button>
        }
      />
    );
  }

  const sendQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;

    const nextHistory: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setChatError(null);
    setLoading(true);

    try {
      const res = await askAssistant({
        document_id: ocr.document_id,
        filename: ocr.filename,
        extracted_text: ocr.extracted_text,
        target_language: selectedLanguage,
        question: trimmed,
        fields: analysis.fields,
        checklist,
        history: nextHistory,
        is_demo: ocr.is_demo,
      });
      setMessages([
        ...nextHistory,
        {
          role: 'assistant',
          content: res.answer,
          grounded_references: res.grounded_references,
          mode: res.mode,
        },
      ]);
    } catch (err) {
      setMessages(messages);
      setChatError({
        msg: err instanceof Error ? err.message : 'Could not reach FormSense Assistant.',
        question: trimmed,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header + Document Context Chip + Language Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--fs-text)]">
            FormSense Assistant
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">
              <FileText className="h-3 w-3" strokeWidth={1.5} />
              {ocr.filename}
            </Badge>
            <span className="text-[12px] text-[var(--fs-text-muted)]">
              {analysis.fields.length} fields in context
            </span>
          </div>
        </div>

        <div className="w-44 shrink-0">
          <Select
            aria-label="Reply language"
            value={selectedLanguage}
            onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name} ({l.native})
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Suggested Questions */}
      <div className="flex flex-wrap gap-1.5">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => void sendQuestion(q)}
            className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--fs-text)] hover:border-[var(--fs-primary)] hover:bg-[var(--fs-primary-tint)] fs-transition cursor-pointer disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Transcript */}
      <Card padding="md" className="h-[440px] overflow-y-auto space-y-4">
        {messages.map((m, idx) => {
          const isUser = m.role === 'user';
          return (
            <div key={idx} className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
              {!isUser && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] text-[var(--fs-text-muted)]">
                  <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.5} />
                </div>
              )}

              <div
                className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap ${
                  isUser
                    ? 'bg-[var(--fs-primary)] text-white'
                    : 'border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] text-[var(--fs-text)]'
                }`}
              >
                {m.content}
                {m.grounded_references && m.grounded_references.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-[var(--fs-border)] flex flex-wrap gap-1">
                    {m.grounded_references.map((ref) => (
                      <Badge key={ref} variant="neutral">
                        Ref: {ref}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {isUser && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] text-[var(--fs-text-muted)]">
                  <User className="h-3.5 w-3.5" strokeWidth={1.5} />
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-[12px] text-[var(--fs-text-muted)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
            <span>Reading form context...</span>
          </div>
        )}

        {chatError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--fs-danger-border)] bg-[var(--fs-danger-bg)] p-3 text-[12px] text-[var(--fs-danger-text)]"
          >
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              {chatError.msg}
            </span>
            <Button
              variant="danger"
              size="sm"
              icon={<RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />}
              onClick={() => void sendQuestion(chatError.question)}
            >
              Retry
            </Button>
          </div>
        )}
      </Card>

      {/* Message Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuestion(input);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a field, required document, or Kannada explanation..."
          aria-label="Ask FormSense Assistant"
          className="h-10 flex-1 rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-3.5 text-[14px] text-[var(--fs-text)] placeholder:text-[var(--fs-text-muted)]"
        />
        <Button
          type="submit"
          variant="primary"
          disabled={loading || !input.trim()}
          icon={<Send className="h-4 w-4" strokeWidth={1.5} />}
          className="h-10"
        >
          Send
        </Button>
      </form>
    </div>
  );
};
