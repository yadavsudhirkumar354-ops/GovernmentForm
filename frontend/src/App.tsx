import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AlertTriangle,
  Globe2,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { AssistantView } from './components/AssistantView';
import { AuthModal } from './components/AuthModal';
import { ChecklistView } from './components/ChecklistView';
import { DashboardOverview } from './components/DashboardOverview';
import { EligibilityView } from './components/EligibilityView';
import { FieldExplorerView } from './components/FieldExplorerView';
import { HistoryView, PrivacyAccessibilityView } from './components/HistoryPrivacyViews';
import { LandingPage } from './components/LandingPage';
import { ProgressReportView } from './components/ProgressReportView';
import { Sidebar } from './components/Sidebar';
import { UploadOcrView } from './components/UploadOcrView';
import {
  analyzeDocument,
  fetchDemoSampleOcr,
  fetchHealth,
  translateDocumentFields,
  type HealthResponse,
} from './lib/api';
import {
  clearAllLocalData,
  deleteDocumentFromSupabase,
  fetchUserHistoryFromSupabase,
  FormSenseApiError,
  getCurrentUser,
  isSupabaseConfigured,
  loadLocalActivity,
  loadLocalHistory,
  saveLocalActivity,
  saveLocalHistory,
  saveSessionToSupabaseDb,
  saveUserPreferencesToSupabase,
  signOutUser,
  supabase,
  uploadPrivateDocumentFile,
} from './lib/supabase';
import {
  SUPPORTED_LANGUAGES,
  type ActivityEvent,
  type AppView,
  type ChecklistDocumentItem,
  type DocumentSessionRecord,
  type EligibilityCheckResponse,
  type LanguageCode,
  type OcrExtractionResponse,
} from './types/formsense';

interface ApiErrorBannerState {
  title: string;
  message: string;
  code?: string;
  retry?: () => void;
}

export function App() {
  const [activeView, setActiveView] = useState<AppView>('landing');
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>('kn');
  const [history, setHistory] = useState<DocumentSessionRecord[]>(() => loadLocalHistory());
  const [activities, setActivities] = useState<ActivityEvent[]>(() => loadLocalActivity());
  const [activeSessionId, setActiveSessionId] = useState<string | null>(() => {
    const initial = loadLocalHistory();
    return initial[0]?.id || null;
  });
  const [draftOcr, setDraftOcr] = useState<OcrExtractionResponse | null>(null);
  const [draftOriginalFile, setDraftOriginalFile] = useState<File | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [apiError, setApiError] = useState<ApiErrorBannerState | null>(null);

  const [darkMode, setDarkMode] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [fontScale, setFontScale] = useState<'normal' | 'large' | 'xl'>('normal');
  const [supabaseConsent, setSupabaseConsent] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    fetchHealth()
      .then((h) => setHealth(h))
      .catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    if (!supabase) return;
    getCurrentUser().then((u) => {
      setUser(u);
      if (u) {
        fetchUserHistoryFromSupabase().then((remote) => {
          if (remote.length > 0) {
            setHistory((prev) => {
              const map = new Map(prev.map((item) => [item.id, item]));
              remote.forEach((r) => map.set(r.id, r));
              return Array.from(map.values());
            });
          }
        });
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      setUser(session?.user || null);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('theme-dark', darkMode);
    root.classList.toggle('high-contrast', highContrast);
    const scaleVal = fontScale === 'xl' ? '1.18' : fontScale === 'large' ? '1.09' : '1';
    root.style.setProperty('--fs-font-scale', scaleVal);

    if (user && isSupabaseConfigured) {
      void saveUserPreferencesToSupabase({
        preferred_language: selectedLanguage,
        theme: darkMode ? 'dark' : 'light',
        high_contrast: highContrast,
        font_scale: fontScale,
        store_documents_consent: supabaseConsent,
      });
    }
  }, [darkMode, highContrast, fontScale, selectedLanguage, supabaseConsent, user]);

  useEffect(() => {
    saveLocalHistory(history);
  }, [history]);

  useEffect(() => {
    saveLocalActivity(activities);
  }, [activities]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const reportApiError = (err: unknown, fallbackTitle: string, retryFn?: () => void) => {
    if (err instanceof FormSenseApiError) {
      let friendlyTitle = fallbackTitle;
      if (err.code === 'GEMINI_INVALID_KEY') friendlyTitle = 'Invalid Gemini API Key';
      else if (err.code === 'GEMINI_QUOTA_EXCEEDED') friendlyTitle = 'Gemini Quota Exceeded';
      else if (err.code === 'GEMINI_INVALID_JSON') friendlyTitle = 'Invalid AI Response';
      else if (err.code === 'GEMINI_NOT_CONFIGURED') friendlyTitle = 'Gemini Secret Not Configured';
      else if (err.code === 'SUPABASE_NOT_CONFIGURED') friendlyTitle = 'Missing Supabase Configuration';
      else if (err.code === 'NETWORK_ERROR' || err.code === 'GEMINI_NETWORK_ERROR') {
        friendlyTitle = 'Network Failure';
      }

      setApiError({
        title: friendlyTitle,
        message: err.message,
        code: err.code,
        retry: err.retryable ? retryFn : undefined,
      });
      return;
    }

    setApiError({
      title: fallbackTitle,
      message: err instanceof Error ? err.message : 'Unexpected error occurred.',
      retry: retryFn,
    });
  };

  const logActivity = (action: string, detail: string) => {
    const evt: ActivityEvent = {
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      action,
      detail,
    };
    setActivities((prev) => [evt, ...prev].slice(0, 25));
  };

  const activeSession = history.find((h) => h.id === activeSessionId) || null;
  const activeOcr = draftOcr || activeSession?.ocr || null;
  const activeAnalysis = activeSession?.analysis || null;

  const updateSession = (
    id: string,
    updater: (prev: DocumentSessionRecord) => DocumentSessionRecord
  ) => {
    setHistory((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = updater(item);
        if (user && supabaseConsent) {
          void saveSessionToSupabaseDb(next, supabaseConsent);
        }
        return next;
      })
    );
  };

  const handleOcrComplete = (ocr: OcrExtractionResponse, originalFile?: File) => {
    setApiError(null);
    setDraftOcr(ocr);
    setDraftOriginalFile(originalFile || null);
    logActivity('OCR Extracted', `${ocr.filename} (${ocr.ocr_engine_used})`);
    showToast(`Extracted text from ${ocr.filename}`);
  };

  const handleRunAnalysis = async (ocr: OcrExtractionResponse, editedText: string) => {
    setAnalyzing(true);
    setApiError(null);
    try {
      const updatedOcr: OcrExtractionResponse = { ...ocr, extracted_text: editedText };

      // Provide first rendered preview image to Gemini multimodal alongside OCR text
      const firstPreview = updatedOcr.preview_images?.[0];
      const analysis = await analyzeDocument({
        document_id: updatedOcr.document_id,
        filename: updatedOcr.filename,
        extracted_text: editedText,
        target_language: selectedLanguage,
        is_demo: updatedOcr.is_demo,
        image_base64: firstPreview,
        mime_type: firstPreview ? 'image/png' : undefined,
        unreadable_or_unclear: updatedOcr.unreadable_or_unclear,
      });

      let storagePath: string | null = null;
      if (user && supabaseConsent && draftOriginalFile && !updatedOcr.is_demo) {
        storagePath = await uploadPrivateDocumentFile(user.id, updatedOcr.document_id, draftOriginalFile);
      }

      const newRecord: DocumentSessionRecord = {
        id: updatedOcr.document_id,
        createdAt: new Date().toISOString(),
        storagePath,
        ocr: updatedOcr,
        analysis,
        checklist: analysis.checklist,
        bookmarkedFieldIds: [],
        completedSteps: [1, 2, 3],
        eligibilityResult: null,
        status: 'awaiting_review',
      };

      setHistory((prev) => [newRecord, ...prev.filter((p) => p.id !== newRecord.id)]);
      setActiveSessionId(newRecord.id);
      setDraftOcr(null);
      setDraftOriginalFile(null);

      if (user && supabaseConsent) {
        await saveSessionToSupabaseDb(newRecord, true, storagePath);
      }

      logActivity(
        'Form Analyzed',
        `${analysis.form_title} (${analysis.fields.length} fields via ${analysis.analysis_mode})`
      );
      showToast(`Explained ${analysis.fields.length} fields in ${analysis.form_title}`);
      setActiveView('fields');
    } catch (err) {
      reportApiError(err, 'Document Analysis Failed', () => void handleRunAnalysis(ocr, editedText));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStartDemo = async () => {
    setDemoLoading(true);
    setApiError(null);
    try {
      const demoOcr = await fetchDemoSampleOcr();
      const demoAnalysis = await analyzeDocument({
        document_id: demoOcr.document_id,
        filename: demoOcr.filename,
        extracted_text: demoOcr.extracted_text,
        target_language: selectedLanguage,
        is_demo: true,
      });
      const record: DocumentSessionRecord = {
        id: demoOcr.document_id,
        createdAt: new Date().toISOString(),
        ocr: demoOcr,
        analysis: demoAnalysis,
        checklist: demoAnalysis.checklist,
        bookmarkedFieldIds: ['f_income'],
        completedSteps: [1, 2, 3],
        eligibilityResult: null,
        status: 'awaiting_review',
      };
      setHistory((prev) => [record, ...prev.filter((p) => p.id !== record.id)]);
      setActiveSessionId(record.id);
      setDraftOcr(null);
      logActivity('Demo Mode Loaded', demoAnalysis.form_title);
      showToast('Demo Scholarship Form loaded! Explore fields, Kannada translation & checklist.');
      setActiveView('fields');
    } catch (err) {
      reportApiError(err, 'Demo Mode Load Failed', () => void handleStartDemo());
    } finally {
      setDemoLoading(false);
    }
  };

  const handleChangeLanguage = async (lang: LanguageCode) => {
    setSelectedLanguage(lang);
    setApiError(null);
    const langName = SUPPORTED_LANGUAGES.find((l) => l.code === lang)?.name || lang;
    if (!activeSession) {
      showToast(`Preferred language set to ${langName}`);
      return;
    }

    setTranslating(true);
    try {
      const tr = await translateDocumentFields({
        target_language: lang,
        fields: activeSession.analysis.fields,
        instructions: activeSession.analysis.important_instructions,
        checklist: activeSession.checklist,
        summary: activeSession.analysis.summary,
        is_demo: activeSession.ocr.is_demo,
      });

      updateSession(activeSession.id, (prev) => ({
        ...prev,
        analysis: {
          ...prev.analysis,
          target_language: lang,
          summary: tr.summary,
          fields: tr.fields,
          important_instructions: tr.instructions,
        },
        checklist: tr.checklist,
      }));
      logActivity('Translated Explanations', `${activeSession.analysis.form_title} → ${langName}`);
      showToast(`Translated guidance to ${langName}`);
    } catch (err) {
      reportApiError(err, 'Translation Failed', () => void handleChangeLanguage(lang));
    } finally {
      setTranslating(false);
    }
  };

  const handleToggleBookmark = (fieldId: string) => {
    if (!activeSession) return;
    updateSession(activeSession.id, (prev) => {
      const exists = prev.bookmarkedFieldIds.includes(fieldId);
      return {
        ...prev,
        bookmarkedFieldIds: exists
          ? prev.bookmarkedFieldIds.filter((id) => id !== fieldId)
          : [...prev.bookmarkedFieldIds, fieldId],
      };
    });
  };

  const handleUpdateChecklistStatus = (
    docId: string,
    status: ChecklistDocumentItem['status']
  ) => {
    if (!activeSession) return;
    updateSession(activeSession.id, (prev) => {
      const nextChecklist = prev.checklist.map((c) => (c.id === docId ? { ...c, status } : c));
      const steps = Array.from(new Set([...prev.completedSteps, 4]));
      return { ...prev, checklist: nextChecklist, completedSteps: steps };
    });
  };

  const handleSaveEligibilityResult = (res: EligibilityCheckResponse) => {
    if (!activeSession) return;
    updateSession(activeSession.id, (prev) => ({
      ...prev,
      eligibilityResult: res,
      completedSteps: Array.from(new Set([...prev.completedSteps, 5])),
    }));
    logActivity('Eligibility Checked', `${activeSession.analysis.form_title}: ${res.overall_label}`);
  };

  const handleToggleStep = (stepNum: number) => {
    if (!activeSession) return;
    updateSession(activeSession.id, (prev) => {
      const exists = prev.completedSteps.includes(stepNum);
      const nextSteps = exists
        ? prev.completedSteps.filter((s) => s !== stepNum)
        : [...prev.completedSteps, stepNum].sort((a, b) => a - b);
      return {
        ...prev,
        completedSteps: nextSteps,
        status: nextSteps.length >= 6 ? 'completed' : 'awaiting_review',
      };
    });
  };

  const handleDeleteSession = (id: string) => {
    const target = history.find((item) => item.id === id);
    if (user && target) {
      void deleteDocumentFromSupabase(id, target.storagePath);
    }
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (activeSessionId === id) {
        setActiveSessionId(next[0]?.id || null);
      }
      return next;
    });
    logActivity('Document Deleted', `Removed session ${id}`);
    showToast('Document deleted from workspace.');
  };

  if (activeView === 'landing') {
    return (
      <LandingPage
        onStartApp={() => setActiveView('dashboard')}
        onStartDemo={() => void handleStartDemo()}
      />
    );
  }

  return (
    <div className="min-h-screen fs-gradient-bg flex flex-col lg:flex-row">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        activeDocName={activeOcr?.filename}
        isDemo={activeOcr?.is_demo}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        mobileOpen={mobileMenuOpen}
        onSetMobileOpen={setMobileMenuOpen}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Workspace Status & Kannada-First Header */}
        <header className="no-print sticky top-0 z-20 fs-glass border-b border-[var(--fs-border)] px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 font-bold text-emerald-700 dark:text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {health ? `OCR: ${health.ocr_engine.toUpperCase()}` : 'OCR Backend Ready (Port 8000)'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/10 px-2.5 py-1 font-bold text-purple-700 dark:text-purple-300">
              <Sparkles className="h-3 w-3" />
              {isSupabaseConfigured
                ? 'AI: Gemini via Supabase Edge Functions'
                : health?.llm_provider === 'gemini'
                ? 'AI: Google Gemini (Backend)'
                : 'AI: Local / Demo Mode'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Kannada-First Primary Toggle */}
            <div className="inline-flex rounded-lg border border-[var(--fs-border)] p-0.5 text-[11px] font-bold">
              <button
                onClick={() => void handleChangeLanguage('kn')}
                className={`rounded-md px-2 py-1 cursor-pointer ${
                  selectedLanguage === 'kn' ? 'bg-blue-600 text-white' : 'text-[var(--fs-text-muted)]'
                }`}
              >
                ಕನ್ನಡ
              </button>
              <button
                onClick={() => void handleChangeLanguage('en')}
                className={`rounded-md px-2 py-1 cursor-pointer ${
                  selectedLanguage === 'en' ? 'bg-blue-600 text-white' : 'text-[var(--fs-text-muted)]'
                }`}
              >
                EN
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <Globe2 className="h-4 w-4 text-blue-600" />
              <select
                aria-label="Global Language Selector"
                value={selectedLanguage}
                onChange={(e) => void handleChangeLanguage(e.target.value as LanguageCode)}
                className="rounded-lg border border-[var(--fs-border)] bg-transparent px-2.5 py-1 text-xs font-bold focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="text-slate-900">
                    {l.name} ({l.native})
                  </option>
                ))}
              </select>
            </div>

            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-blue-500/10 px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:text-blue-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {user.email}
                </span>
                <button
                  onClick={() => {
                    void signOutUser();
                    showToast('Signed out.');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--fs-border)] px-2.5 py-1 text-xs font-bold hover:border-rose-400 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
            )}
          </div>
        </header>

        {/* Global Retryable Error Alert */}
        {apiError && (
          <div className="no-print mx-auto mt-4 w-full max-w-7xl px-4 sm:px-8">
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 dark:bg-rose-950/50 p-4 text-rose-900 dark:text-rose-100 shadow-sm">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm">
                  <p className="font-extrabold">
                    {apiError.title}
                    {apiError.code ? ` (${apiError.code})` : ''}
                  </p>
                  <p className="mt-0.5 text-rose-800 dark:text-rose-200">{apiError.message}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {apiError.retry && (
                  <button
                    onClick={apiError.retry}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                )}
                <button
                  onClick={() => setApiError(null)}
                  className="rounded-lg p-1 hover:bg-rose-200/50 cursor-pointer"
                  aria-label="Dismiss error"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Workspace Content */}
        <main className="flex-1 px-4 py-6 sm:px-8 max-w-7xl w-full mx-auto">
          {activeView === 'dashboard' && (
            <DashboardOverview
              history={history}
              activities={activities}
              selectedLanguage={selectedLanguage}
              onChangeLanguage={(l) => void handleChangeLanguage(l)}
              onNavigate={setActiveView}
              onStartDemo={() => void handleStartDemo()}
              onSelectSession={(id) => {
                setActiveSessionId(id);
                setDraftOcr(null);
                setActiveView('fields');
              }}
              onDeleteSession={handleDeleteSession}
              demoLoading={demoLoading}
            />
          )}

          {activeView === 'upload' && (
            <UploadOcrView
              currentOcr={activeOcr}
              onOcrComplete={handleOcrComplete}
              onRunAnalysis={handleRunAnalysis}
              onLoadDemo={handleStartDemo}
              analyzing={analyzing}
            />
          )}

          {activeView === 'fields' && (
            <FieldExplorerView
              analysis={activeAnalysis}
              selectedLanguage={selectedLanguage}
              onChangeLanguage={handleChangeLanguage}
              translating={translating}
              bookmarkedIds={activeSession?.bookmarkedFieldIds || []}
              onToggleBookmark={handleToggleBookmark}
              onGoToUpload={() => setActiveView('upload')}
            />
          )}

          {activeView === 'checklist' && (
            <ChecklistView
              formTitle={activeAnalysis?.form_title}
              checklist={activeSession?.checklist || []}
              onUpdateStatus={handleUpdateChecklistStatus}
              onGoToUpload={() => setActiveView('upload')}
            />
          )}

          {activeView === 'eligibility' && (
            <EligibilityView
              analysis={activeAnalysis}
              selectedLanguage={selectedLanguage}
              savedResult={activeSession?.eligibilityResult}
              onSaveResult={handleSaveEligibilityResult}
              onGoToUpload={() => setActiveView('upload')}
            />
          )}

          {activeView === 'assistant' && (
            <AssistantView
              ocr={activeOcr}
              analysis={activeAnalysis}
              checklist={activeSession?.checklist || []}
              selectedLanguage={selectedLanguage}
              onGoToUpload={() => setActiveView('upload')}
            />
          )}

          {activeView === 'tracker' && (
            <ProgressReportView
              ocr={activeOcr}
              analysis={activeAnalysis}
              checklist={activeSession?.checklist || []}
              eligibilityResult={activeSession?.eligibilityResult}
              selectedLanguage={selectedLanguage}
              completedSteps={activeSession?.completedSteps || []}
              onToggleStep={handleToggleStep}
              onRecordExport={() => {
                if (activeSession) {
                  updateSession(activeSession.id, (prev) => ({
                    ...prev,
                    completedSteps: Array.from(new Set([...prev.completedSteps, 6])),
                    status: 'completed',
                  }));
                }
                logActivity('PDF Report Exported', activeOcr?.filename || 'FormSense Report');
                showToast('Downloaded FormSense PDF report.');
              }}
              onGoToUpload={() => setActiveView('upload')}
            />
          )}

          {activeView === 'history' && (
            <HistoryView
              history={history}
              onSelectSession={(id) => {
                setActiveSessionId(id);
                setDraftOcr(null);
                setActiveView('fields');
              }}
              onDeleteSession={handleDeleteSession}
            />
          )}

          {activeView === 'privacy' && (
            <PrivacyAccessibilityView
              fontScale={fontScale}
              onChangeFontScale={setFontScale}
              highContrast={highContrast}
              onToggleHighContrast={() => setHighContrast((h) => !h)}
              darkMode={darkMode}
              onToggleDark={() => setDarkMode((d) => !d)}
              supabaseConsent={supabaseConsent}
              onToggleSupabaseConsent={() => setSupabaseConsent((c) => !c)}
              onWipeAllData={() => {
                clearAllLocalData();
                setHistory([]);
                setActivities([]);
                setActiveSessionId(null);
                setDraftOcr(null);
                showToast('All local documents and activity cleared.');
              }}
            />
          )}
        </main>
      </div>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          showToast('Signed in to FormSense!');
          fetchUserHistoryFromSupabase().then((remote) => {
            if (remote.length > 0) setHistory(remote);
          });
        }}
      />

      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 rounded-2xl bg-slate-900 text-white px-4 py-3 text-xs font-bold shadow-2xl border border-slate-700">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
