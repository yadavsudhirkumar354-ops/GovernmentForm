import React, { useState } from 'react';
import { Bot, Info, Loader2, Send, Sparkles, User } from 'lucide-react';
import { askAssistant } from '../lib/api';
import type {
  AnalyzeDocumentResponse,
  ChatMessage,
  ChecklistDocumentItem,
  LanguageCode,
  OcrExtractionResponse,
} from '../types/formsense';

interface AssistantViewProps {
  ocr: OcrExtractionResponse | null;
  analysis: AnalyzeDocumentResponse | null;
  checklist: ChecklistDocumentItem[];
  selectedLanguage: LanguageCode;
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
  onGoToUpload,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hello! I am FormSense Assistant. Ask me anything about the fields, required documents, or Kannada/regional explanations for your currently loaded form.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatError, setChatError] = useState<{ msg: string; question: string } | null>(null);

  if (!ocr || !analysis) {
    return (
      <div className="fs-card rounded-3xl p-10 text-center">
        <Info className="mx-auto h-10 w-10 text-blue-500" />
        <h2 className="mt-3 text-lg font-extrabold">Load a Document First</h2>
        <p className="mt-1 text-sm text-[var(--fs-text-muted)]">
          FormSense Assistant answers questions grounded in your uploaded document. Upload a form or load Demo Mode to start chatting.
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <Bot className="h-6 w-6 text-purple-600" />
            FormSense Assistant
          </h1>
          <p className="text-xs sm:text-sm text-[var(--fs-text-muted)]">
            Grounded strictly in <span className="font-bold">{ocr.filename}</span> ({analysis.fields.length} fields loaded).
          </p>
        </div>
        {ocr.is_demo && (
          <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-purple-700">
            <Sparkles className="h-3.5 w-3.5" /> Demo Form Context
          </span>
        )}
      </div>

      {/* Suggested Question Buttons */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            onClick={() => void sendQuestion(q)}
            disabled={loading}
            className="rounded-full fs-glass px-3.5 py-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:border-blue-500 transition cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Transcript */}
      <div className="fs-card rounded-2xl p-4 sm:p-5 h-[430px] overflow-y-auto space-y-4">
        {messages.map((m, idx) => {
          const isUser = m.role === 'user';
          return (
            <div key={idx} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
              {!isUser && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  isUser
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                    : 'bg-slate-100/90 dark:bg-slate-800/80 text-[var(--fs-text)]'
                }`}
              >
                {m.content}
                {m.grounded_references && m.grounded_references.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-300/40 flex flex-wrap gap-1.5">
                    {m.grounded_references.map((ref) => (
                      <span
                        key={ref}
                        className="rounded-md bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300"
                      >
                        Ref: {ref}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              {isUser && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 dark:bg-slate-700">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          );
        })}
        {loading && (
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fs-text-muted)]">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            Reading your form sections…
          </div>
        )}
        {chatError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-200">
            <span>{chatError.msg}</span>
            <button
              onClick={() => void sendQuestion(chatError.question)}
              className="rounded-lg bg-rose-600 px-3 py-1 font-bold text-white cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Input Bar */}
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
          placeholder="Ask about any field, document, or Kannada explanation..."
          className="flex-1 rounded-xl fs-card px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3 text-sm font-bold text-white shadow cursor-pointer disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          Send
        </button>
      </form>
    </div>
  );
};
