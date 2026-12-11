import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Activity,
  AlertTriangle,
  LogIn,
  RefreshCw,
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
import {
  CommandSearch,
  TricolorStripe,
  UtilityBar,
  type FontSizePreset,
} from './components/PortalChrome';
import { ProgressReportView } from './components/ProgressReportView';
import { NAV_ITEMS, Sidebar, type ThemePreference } from './components/Sidebar';
import { Badge, Button, Toast } from './components/ui';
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

const SIDEBAR_COLLAPSED_KEY = 'formsense_sidebar_collapsed_v1';
const THEME_PREF_KEY = 'formsense_theme_v1';
const FONT_SIZE_KEY = 'formsense_font_size_v1';
const HIGH_CONTRAST_KEY = 'formsense_high_contrast_v1';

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
  const [statusPopoverOpen, setStatusPopoverOpen] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [apiError, setApiError] = useState<ApiErrorBannerState | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [themePreference, setThemePreference] = useState<ThemePreference>(() => {
    try {
      const saved = localStorage.getItem(THEME_PREF_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );
  const [highContrast, setHighContrast] = useState<boolean>(() => {
    try {
      return localStorage.getItem(HIGH_CONTRAST_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [fontScale, setFontScale] = useState<FontSizePreset>(() => {
    try {
      const saved = localStorage.getItem(FONT_SIZE_KEY);
      if (saved === 'small' || saved === 'normal' || saved === 'large') return saved;
    } catch {
      // ignore
    }
    return 'normal';
  });
  const [supabaseConsent, setSupabaseConsent] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const effectiveDark =
    themePreference === 'dark' || (themePreference === 'system' && systemPrefersDark);

  useEffect(() => {
    fetchHealth()
      .then((h) => setHealth(h))
      .catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(sidebarCollapsed));
    } catch {
      // ignore
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_PREF_KEY, themePreference);
    } catch {
      // ignore
    }
  }, [themePreference]);

  useEffect(() => {
    try {
      localStorage.setItem(FONT_SIZE_KEY, fontScale);
      localStorage.setItem(HIGH_CONTRAST_KEY, String(highContrast));
    } catch {
      // ignore
    }
  }, [fontScale, highContrast]);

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
    root.classList.toggle('theme-dark', effectiveDark);
    root.classList.toggle('high-contrast', highContrast);
    const scaleVal = fontScale === 'large' ? '1.15' : fontScale === 'small' ? '0.9' : '1';
    root.style.setProperty('--fs-font-scale', scaleVal);

    if (user && isSupabaseConfigured) {
      const dbFont = fontScale === 'large' ? 'large' : 'normal';
      void saveUserPreferencesToSupabase({
        preferred_language: selectedLanguage,
        theme: effectiveDark ? 'dark' : 'light',
        high_contrast: highContrast,
        font_scale: dbFont,
        store_documents_consent: supabaseConsent,
      });
    }
  }, [effectiveDark, highContrast, fontScale, selectedLanguage, supabaseConsent, user]);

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (err instanceof FormSenseApiError) {
      let friendlyTitle = fallbackTitle;
      if (err.code === 'GEMINI_INVALID_KEY') friendlyTitle = 'Invalid Gemini API key';
      else if (err.code === 'GEMINI_QUOTA_EXCEEDED') friendlyTitle = 'Gemini quota exceeded';
      else if (err.code === 'GEMINI_INVALID_JSON') friendlyTitle = 'Invalid AI response';
      else if (err.code === 'GEMINI_NOT_CONFIGURED') friendlyTitle = 'Gemini secret not configured';
      else if (err.code === 'SUPABASE_NOT_CONFIGURED') friendlyTitle = 'Missing Supabase configuration';
      else if (err.code === 'NETWORK_ERROR' || err.code === 'GEMINI_NETWORK_ERROR') {
        friendlyTitle = 'Network failure';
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
    logActivity('OCR extracted', `${ocr.filename} (${ocr.ocr_engine_used})`);
    showToast(`Extracted text from ${ocr.filename}`);
  };

  const handleRunAnalysis = async (ocr: OcrExtractionResponse, editedText: string) => {
    setAnalyzing(true);
    setApiError(null);
    try {
      const updatedOcr: OcrExtractionResponse = { ...ocr, extracted_text: editedText };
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

      logActivity('Form analyzed', `${analysis.form_title} (${analysis.fields.length} fields)`);
      showToast(`Explained ${analysis.fields.length} fields in ${analysis.form_title}`);
      setActiveView('fields');
    } catch (err) {
      reportApiError(err, 'Document analysis failed', () => void handleRunAnalysis(ocr, editedText));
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
      logActivity('Sample application loaded', demoAnalysis.form_title);
      showToast('Sample scholarship form loaded.');
      setActiveView('fields');
    } catch (err) {
      reportApiError(err, 'Could not load sample form', () => void handleStartDemo());
    } finally {
      setDemoLoading(false);
    }
  };

  const handleChangeLanguage = async (lang: LanguageCode) => {
    setSelectedLanguage(lang);
    setApiError(null);
    const langName = SUPPORTED_LANGUAGES.find((l) => l.code === lang)?.name || lang;
    if (!activeSession) {
      showToast(`Language set to ${langName}`);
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
      logActivity('Translated guidance', `${activeSession.analysis.form_title} → ${langName}`);
      showToast(`Translated guidance to ${langName}`);
    } catch (err) {
      reportApiError(err, 'Translation failed', () => void handleChangeLanguage(lang));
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
    logActivity('Eligibility checked', `${activeSession.analysis.form_title}: ${res.overall_label}`);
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
    logActivity('Document deleted', `Removed session ${id}`);
    showToast('Document deleted from workspace.');
  };

  if (activeView === 'landing') {
    return (
      <>
        <LandingPage
          onStartApp={(initialView) => setActiveView(initialView || 'dashboard')}
          onStartDemo={() => void handleStartDemo()}
          history={history}
          activeSession={activeSession}
          onSelectSession={(id) => {
            setActiveSessionId(id);
            setDraftOcr(null);
            setActiveView('fields');
          }}
          selectedLanguage={selectedLanguage}
          onChangeLanguage={(l) => void handleChangeLanguage(l)}
          translating={translating}
          fontSize={fontScale}
          onChangeFontSize={setFontScale}
          highContrast={highContrast}
          onToggleHighContrast={() => setHighContrast((h) => !h)}
          user={user}
          onOpenAuth={() => setAuthModalOpen(true)}
        />
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={() => {
            showToast('Signed in to FormSense.');
            fetchUserHistoryFromSupabase().then((remote) => {
              if (remote.length > 0) setHistory(remote);
            });
          }}
        />
        <Toast message={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const currentNavLabel =
    NAV_ITEMS.find((item) => item.id === activeView)?.label || 'Overview';

  return (
    <div className="min-h-screen bg-[var(--fs-bg)] text-[var(--fs-text)] flex flex-col">
      {/* Portal Top Stripe + Compact 32px Utility Bar (Single Language & Accessibility Controls) */}
      <TricolorStripe />
      <UtilityBar
        compact
        selectedLanguage={selectedLanguage}
        onChangeLanguage={(l) => void handleChangeLanguage(l)}
        translating={translating}
        fontSize={fontScale}
        onChangeFontSize={setFontScale}
        highContrast={highContrast}
        onToggleHighContrast={() => setHighContrast((h) => !h)}
        onOpenAccessibility={() => setActiveView('privacy')}
      />

      <div className="flex-1 flex flex-col lg:flex-row min-w-0">
        <Sidebar
          activeView={activeView}
          onSelectView={setActiveView}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          activeDocName={activeOcr?.filename}
          isDemo={activeOcr?.is_demo}
          themePreference={themePreference}
          onChangeTheme={setThemePreference}
          user={user}
          onOpenAuth={() => setAuthModalOpen(true)}
          onSignOut={() => {
            void signOutUser();
            showToast('Signed out.');
          }}
          mobileOpen={mobileMenuOpen}
          onSetMobileOpen={setMobileMenuOpen}
        />

        <div className="flex-1 flex flex-col min-w-0">
          {/* App Top Bar: Breadcrumb Left, Search Center, System Status + Sign in Right */}
          <header className="no-print sticky top-0 z-20 border-b border-[var(--fs-border)] bg-[var(--fs-surface)] px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0 text-[13px]">
              <span className="hidden sm:inline text-[var(--fs-text-muted)]">FormSense</span>
              <span className="hidden sm:inline text-[var(--fs-text-muted)]">/</span>
              <span className="truncate font-semibold text-[var(--fs-text)]">
                {currentNavLabel}
              </span>
            </div>

            <div className="hidden md:flex flex-1 justify-center px-4">
              <CommandSearch
                history={history}
                activeSession={activeSession}
                onSelectView={setActiveView}
                onSelectSession={(id) => {
                  setActiveSessionId(id);
                  setDraftOcr(null);
                }}
                onStartDemo={() => void handleStartDemo()}
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setStatusPopoverOpen((o) => !o)}
                  aria-expanded={statusPopoverOpen}
                  aria-label="System status"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2.5 text-[12px] font-medium text-[var(--fs-text-muted)] hover:text-[var(--fs-text)] hover:bg-[var(--fs-surface-subtle)] fs-transition cursor-pointer"
                >
                  <Activity className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span className="hidden sm:inline">System status</span>
                </button>

                {statusPopoverOpen && (
                  <div
                    role="dialog"
                    aria-label="System status details"
                    className="absolute right-0 mt-2 w-64 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-3.5 text-[12px] shadow-sm space-y-2 z-40"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--fs-text)]">System status</span>
                      <button
                        type="button"
                        onClick={() => setStatusPopoverOpen(false)}
                        className="rounded p-0.5 text-[var(--fs-text-muted)] hover:text-[var(--fs-text)] cursor-pointer"
                        aria-label="Close system status"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[var(--fs-text-muted)]">
                      <span>OCR service</span>
                      <Badge variant={health ? 'success' : 'neutral'}>
                        {health ? health.ocr_engine.toUpperCase() : 'Offline'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-[var(--fs-text-muted)]">
                      <span>AI engine</span>
                      <Badge variant="info">
                        {isSupabaseConfigured
                          ? 'Gemini / Edge'
                          : health?.llm_provider === 'gemini'
                          ? 'Gemini'
                          : 'Demo / Local'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-[var(--fs-text-muted)]">
                      <span>Database</span>
                      <Badge variant={isSupabaseConfigured ? 'success' : 'neutral'}>
                        {isSupabaseConfigured ? 'Supabase' : 'Local'}
                      </Badge>
                    </div>
                  </div>
                )}
              </div>

              {!user && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<LogIn className="h-3.5 w-3.5" strokeWidth={1.5} />}
                  onClick={() => setAuthModalOpen(true)}
                >
                  Sign in
                </Button>
              )}
            </div>
          </header>

          {apiError && (
            <div className="no-print mx-auto mt-4 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
              <div
                role="alert"
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-bg)] p-4 text-[var(--fs-danger-text)]"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                  <div className="text-[13px]">
                    <p className="font-semibold">
                      {apiError.title}
                      {apiError.code ? ` (${apiError.code})` : ''}
                    </p>
                    <p className="mt-0.5">{apiError.message}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {apiError.retry && (
                    <Button
                      variant="danger"
                      size="sm"
                      icon={<RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />}
                      onClick={apiError.retry}
                    >
                      Retry
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => setApiError(null)}
                    className="rounded p-1 hover:opacity-80 cursor-pointer"
                    aria-label="Dismiss error"
                  >
                    <X className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </div>
          )}

          <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
            {activeView === 'dashboard' && (
              <DashboardOverview
                history={history}
                activities={activities}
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
                onNavigate={setActiveView}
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
                  logActivity('PDF report exported', activeOcr?.filename || 'FormSense Report');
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
                themePreference={themePreference}
                onChangeTheme={setThemePreference}
                supabaseConsent={supabaseConsent}
                onToggleSupabaseConsent={() => setSupabaseConsent((c) => !c)}
                health={health}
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
      </div>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          showToast('Signed in to FormSense.');
          fetchUserHistoryFromSupabase().then((remote) => {
            if (remote.length > 0) setHistory(remote);
          });
        }}
      />

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
