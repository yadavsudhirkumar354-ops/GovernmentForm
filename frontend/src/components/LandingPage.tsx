import React, { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ExternalLink,
  FileCheck2,
  FileSearch,
  FileText,
  Lock,
  LogIn,
  Menu,
  MessageSquare,
  ScanText,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  type AppView,
  type DocumentSessionRecord,
  type LanguageCode,
} from '../types/formsense';
import { DecorativeWheelMotif, Logo } from './Logo';
import {
  CommandSearch,
  InfoTickerStrip,
  TricolorStripe,
  UtilityBar,
  type FontSizePreset,
} from './PortalChrome';
import { Badge, Button, Card } from './ui';

interface LandingPageProps {
  onStartApp: (initialView?: AppView) => void;
  onStartDemo: () => void;
  history: DocumentSessionRecord[];
  activeSession: DocumentSessionRecord | null;
  onSelectSession: (id: string) => void;
  selectedLanguage: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  translating: boolean;
  fontSize: FontSizePreset;
  onChangeFontSize: (size: FontSizePreset) => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  user: User | null;
  onOpenAuth: () => void;
}

const CAPABILITIES = [
  {
    icon: FileSearch,
    title: 'Field Explorer',
    desc: 'Read plain-language explanations, Kannada & regional translations, examples, and common mistakes for each field.',
    view: 'fields' as AppView,
  },
  {
    icon: FileCheck2,
    title: 'Checklist',
    desc: 'Detect required, optional, and conditional attachments strictly from the application instructions.',
    view: 'checklist' as AppView,
  },
  {
    icon: CheckSquare,
    title: 'Eligibility',
    desc: 'Compare your details against stated scheme criteria with clear status indicators and zero fabricated rules.',
    view: 'eligibility' as AppView,
  },
  {
    icon: MessageSquare,
    title: 'Assistant',
    desc: 'Ask questions grounded directly in your uploaded form in English or regional languages.',
    view: 'assistant' as AppView,
  },
  {
    icon: FileText,
    title: 'Reports',
    desc: 'Track 6 readiness steps and export or print a structured PDF summary for verification.',
    view: 'tracker' as AppView,
  },
];

const FAQS = [
  {
    q: 'Is FormSense affiliated with a government department?',
    a: 'No. FormSense is an independent citizen assistance tool. Always verify final rules, fees, and submission deadlines directly on the official portal.',
  },
  {
    q: 'Does FormSense submit applications on my behalf?',
    a: 'No. FormSense explains fields, checks document requirements, and helps you prepare accurately so you can complete and submit your application independently.',
  },
  {
    q: 'How is uploaded document text handled?',
    a: 'Documents are validated for file type and size (15 MB max), processed transiently for OCR and field explanation, never used for model training, and can be deleted anytime.',
  },
  {
    q: 'What happens if my scanned document is blurry?',
    a: 'FormSense checks OCR character yield and confidence scores. Unreadable scans trigger a warning requesting a clearer image instead of guessing hidden text.',
  },
];

const OFFICIAL_PORTALS = [
  { name: 'National Portal of India', domain: 'india.gov.in', url: 'https://www.india.gov.in/' },
  { name: 'myScheme Portal', domain: 'myscheme.gov.in', url: 'https://www.myscheme.gov.in/' },
  { name: 'National Scholarship Portal', domain: 'scholarships.gov.in', url: 'https://scholarships.gov.in/' },
  { name: 'Digital India', domain: 'digitalindia.gov.in', url: 'https://www.digitalindia.gov.in/' },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartApp,
  onStartDemo,
  history,
  activeSession,
  onSelectSession,
  selectedLanguage,
  onChangeLanguage,
  translating,
  fontSize,
  onChangeFontSize,
  highContrast,
  onToggleHighContrast,
  user,
  onOpenAuth,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const totalFieldsExplained = history.reduce((acc, h) => acc + h.analysis.fields.length, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--fs-bg)] text-[var(--fs-text)]">
      {/* 1. Tricolor Accent + 2. Navy Utility Bar */}
      <TricolorStripe />
      <UtilityBar
        selectedLanguage={selectedLanguage}
        onChangeLanguage={onChangeLanguage}
        translating={translating}
        fontSize={fontSize}
        onChangeFontSize={onChangeFontSize}
        highContrast={highContrast}
        onToggleHighContrast={onToggleHighContrast}
        onOpenAccessibility={() => onStartApp('privacy')}
      />

      {/* 3. Main Header (72px, white, hairline bottom border) */}
      <header className="sticky top-0 z-30 border-b border-[var(--fs-border)] bg-[var(--fs-surface)]">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="shrink-0">
            <Logo />
          </div>

          <div className="hidden md:flex flex-1 justify-center px-4">
            <CommandSearch
              history={history}
              activeSession={activeSession}
              onSelectView={(v) => onStartApp(v)}
              onSelectSession={onSelectSession}
              onStartDemo={onStartDemo}
            />
          </div>

          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {user ? (
              <Button variant="secondary" size="sm" onClick={() => onStartApp('dashboard')}>
                {user.email?.split('@')[0] || 'Account'}
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                icon={<LogIn className="h-3.5 w-3.5" strokeWidth={1.5} />}
                onClick={onOpenAuth}
              >
                Sign in
              </Button>
            )}
            <Button variant="primary" size="sm" onClick={() => onStartApp('dashboard')}>
              Open workspace
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMobileNavOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileNavOpen}
            className="md:hidden rounded-lg border border-[var(--fs-border)] p-2 text-[var(--fs-text)] cursor-pointer"
          >
            {mobileNavOpen ? (
              <X className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>

        {/* Mobile Search + Nav Panel */}
        {mobileNavOpen && (
          <div className="md:hidden border-t border-[var(--fs-border)] bg-[var(--fs-surface)] px-4 py-3 space-y-3">
            <CommandSearch
              history={history}
              activeSession={activeSession}
              onSelectView={(v) => {
                setMobileNavOpen(false);
                onStartApp(v);
              }}
              onSelectSession={(id) => {
                setMobileNavOpen(false);
                onSelectSession(id);
              }}
              onStartDemo={() => {
                setMobileNavOpen(false);
                onStartDemo();
              }}
            />
            <div className="flex flex-wrap gap-2">
              {!user && (
                <Button variant="secondary" size="sm" onClick={onOpenAuth}>
                  Sign in
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={() => onStartApp('dashboard')}>
                Open workspace
              </Button>
              <Button variant="secondary" size="sm" onClick={onStartDemo}>
                Try sample application
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* 4. Info Ticker Strip (36px, #EAF1FB, Pause/Play) */}
      <InfoTickerStrip />

      {/* Main Content */}
      <main id="main-content" className="flex-1">
        {/* Hero Section (Light/White, Left-aligned, Sample Preview Right) */}
        <section className="border-b border-[var(--fs-border)] bg-[var(--fs-surface)]">
          <div className="mx-auto max-w-7xl px-4 pt-10 pb-16 sm:px-6 lg:pt-14 lg:pb-20">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-5">
                <h1 className="text-[32px] sm:text-[40px] font-semibold tracking-tight leading-[1.15] text-[var(--fs-text)]">
                  Understand any government form before you apply
                </h1>

                <p className="text-[15px] sm:text-[16px] text-[var(--fs-text-muted)] leading-relaxed max-w-xl">
                  Upload a scholarship, welfare, or public-service form to get plain-language field explanations, regional translations, and document checklists.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button
                    variant="primary"
                    icon={<UploadCloud className="h-4 w-4" strokeWidth={1.5} />}
                    onClick={() => onStartApp('upload')}
                  >
                    Upload a document
                  </Button>
                  <Button variant="secondary" onClick={onStartDemo}>
                    Try sample application
                  </Button>
                </div>

                <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-[13px] text-[var(--fs-text-muted)]">
                  <li className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#138808]" strokeWidth={1.5} />
                    <span>Works with PDF, JPG, PNG</span>
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#138808]" strokeWidth={1.5} />
                    <span>9 Indian languages</span>
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#138808]" strokeWidth={1.5} />
                    <span>Your files stay private</span>
                  </li>
                </ul>
              </div>

              {/* Right: Clean Field Explorer Sample Preview */}
              <div className="lg:col-span-6">
                <Card padding="md" className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[var(--fs-border)] pb-3">
                    <span className="text-[13px] font-semibold text-[var(--fs-text)]">
                      Field Explorer preview
                    </span>
                    <Badge variant="info">Sample</Badge>
                  </div>

                  <div className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold text-[var(--fs-text)]">
                        Annual Family Income (in INR)*
                      </span>
                      <Badge variant="danger">Required</Badge>
                    </div>
                    <p className="text-[12px] text-[var(--fs-text-muted)]">
                      Section B · Family Income &amp; Banking Details
                    </p>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="rounded-lg border border-[var(--fs-border)] p-3 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fs-text-muted)]">
                        Plain English
                      </p>
                      <p className="text-[13px] text-[var(--fs-text)]">
                        Enter total yearly family income as printed on your official Income Certificate.
                      </p>
                    </div>
                    <div className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-soft-blue)] p-3 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fs-primary-tint-text)]">
                        Kannada (ಕನ್ನಡ)
                      </p>
                      <p className="text-[13px] text-[var(--fs-text)]">
                        ನಿಮ್ಮ ಕುಟುಂಬದ ಒಂದು ವರ್ಷದ ಒಟ್ಟು ಆದಾಯವನ್ನು ಇಲ್ಲಿ ನಮೂದಿಸಿ.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] px-3 py-2 text-[12px] text-[var(--fs-text-muted)]">
                    <span>Avoid: Entering monthly salary instead of annual income</span>
                    <span className="font-medium text-[var(--fs-primary)]">Sample data</span>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Overlapping Stats Band (Real capabilities & live counts only) */}
        <section aria-label="Platform capabilities summary" className="mx-auto max-w-6xl px-4 sm:px-6 -mt-8">
          <div className="rounded-[10px] border border-[var(--fs-border)] bg-[var(--fs-surface)] grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[var(--fs-border)]">
            <div className="p-4 sm:p-5">
              <p className="text-[24px] font-semibold tabular-nums text-[var(--fs-navy)] dark:text-[var(--fs-primary-strong)]">
                {SUPPORTED_LANGUAGES.length}
              </p>
              <p className="mt-1 text-[12px] font-medium uppercase tracking-wide text-[var(--fs-text-muted)]">
                Languages supported
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-[24px] font-semibold tabular-nums text-[var(--fs-navy)] dark:text-[var(--fs-primary-strong)]">
                3
              </p>
              <p className="mt-1 text-[12px] font-medium uppercase tracking-wide text-[var(--fs-text-muted)]">
                Accepted formats (PDF, JPG, PNG)
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-[24px] font-semibold tabular-nums text-[var(--fs-navy)] dark:text-[var(--fs-primary-strong)]">
                {totalFieldsExplained > 0 ? totalFieldsExplained : '6 steps'}
              </p>
              <p className="mt-1 text-[12px] font-medium uppercase tracking-wide text-[var(--fs-text-muted)]">
                {totalFieldsExplained > 0 ? 'Form fields explained' : 'Readiness workflow'}
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-[24px] font-semibold tabular-nums text-[var(--fs-navy)] dark:text-[var(--fs-primary-strong)]">
                {history.length > 0 ? history.length : '15 MB'}
              </p>
              <p className="mt-1 text-[12px] font-medium uppercase tracking-wide text-[var(--fs-text-muted)]">
                {history.length > 0 ? 'Documents processed' : 'Max upload size'}
              </p>
            </div>
          </div>
        </section>

        {/* How It Works (4 Numbered Steps) */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mb-7">
            <h2 className="text-[22px] font-semibold text-[var(--fs-text)]">How it works</h2>
            <p className="mt-1 text-[14px] text-[var(--fs-text-muted)]">
              Four clear steps from scanned paperwork to verified checklists and guidance.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: '01',
                icon: UploadCloud,
                title: 'Upload document',
                desc: 'Select a PDF, JPG, or PNG application form up to 15 MB.',
              },
              {
                num: '02',
                icon: ScanText,
                title: 'Extract & verify text',
                desc: 'OCR reads headings, labels, checkboxes, and instructions for review.',
              },
              {
                num: '03',
                icon: FileSearch,
                title: 'Understand every field',
                desc: 'Read plain English, Kannada, and regional explanations with examples.',
              },
              {
                num: '04',
                icon: FileCheck2,
                title: 'Check docs & export',
                desc: 'Prepare missing certificates, check criteria, and print your PDF summary.',
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <Card key={step.num} padding="md" className="rounded-[10px] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold tabular-nums text-[var(--fs-primary)]">
                      STEP {step.num}
                    </span>
                    <Icon className="h-4 w-4 text-[var(--fs-text-muted)]" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-[15px] font-semibold text-[var(--fs-text)]">{step.title}</h3>
                  <p className="text-[13px] text-[var(--fs-text-muted)] leading-relaxed">
                    {step.desc}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* What You Can Do (5 Flat Cards) */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <div className="mb-7">
            <h2 className="text-[22px] font-semibold text-[var(--fs-text)]">What you can do</h2>
            <p className="mt-1 text-[14px] text-[var(--fs-text-muted)]">
              Practical tools built for students, parents, and citizens completing official forms.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <button
                  key={cap.title}
                  type="button"
                  onClick={() => onStartApp(cap.view)}
                  className="text-left rounded-[10px] border border-[var(--fs-border)] bg-[var(--fs-surface)] p-4 hover:border-[var(--fs-primary)] fs-transition cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] text-[var(--fs-primary)]">
                      <Icon className="h-4 w-4" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-[15px] font-semibold text-[var(--fs-text)]">
                      {cap.title}
                    </h3>
                    <p className="text-[13px] text-[var(--fs-text-muted)] leading-relaxed">
                      {cap.desc}
                    </p>
                  </div>
                  <span className="text-[12px] font-medium text-[var(--fs-primary)]">
                    Open {cap.title}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Supported Languages */}
        <section id="languages" className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <Card padding="lg" className="rounded-[10px] space-y-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-[20px] font-semibold text-[var(--fs-text)]">
                  Supported languages
                </h2>
                <p className="mt-1 text-[13px] text-[var(--fs-text-muted)]">
                  Select any of the 9 supported languages in the top bar while keeping key official terms readable.
                </p>
              </div>
              <span className="text-[12px] font-medium text-[var(--fs-text-muted)]">
                Kannada &amp; English primary
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onChangeLanguage(lang.code)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] fs-transition cursor-pointer ${
                    selectedLanguage === lang.code
                      ? 'border-[var(--fs-primary)] bg-[var(--fs-soft-blue)] font-semibold text-[var(--fs-primary-tint-text)]'
                      : 'border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] text-[var(--fs-text)] hover:border-[var(--fs-border-strong)]'
                  }`}
                >
                  <span>{lang.name}</span>
                  <span className="text-[var(--fs-text-muted)]">{lang.native}</span>
                </button>
              ))}
            </div>
          </Card>
        </section>

        {/* Privacy & Accessibility Summary + FAQ */}
        <section id="faq" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card padding="lg" className="lg:col-span-5 rounded-[10px] space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--fs-primary)]" strokeWidth={1.5} />
                <h2 className="text-[18px] font-semibold text-[var(--fs-text)]">
                  Privacy &amp; accessibility
                </h2>
              </div>
              <ul className="space-y-2.5 text-[13px] text-[var(--fs-text-muted)]">
                <li className="flex items-start gap-2">
                  <Lock className="h-4 w-4 shrink-0 mt-0.5 text-[var(--fs-text-muted)]" strokeWidth={1.5} />
                  <span>Files are validated by magic bytes and never used for AI training.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#138808]" strokeWidth={1.5} />
                  <span>Text resize (A− / A / A+), high-contrast palette, and keyboard navigation.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#138808]" strokeWidth={1.5} />
                  <span>Optional cloud history sync only when signed in with explicit consent.</span>
                </li>
              </ul>
              <Button variant="secondary" size="sm" onClick={() => onStartApp('privacy')}>
                Open accessibility &amp; privacy settings
              </Button>
            </Card>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="text-[18px] font-semibold text-[var(--fs-text)]">
                Frequently asked questions
              </h2>
              <div className="divide-y divide-[var(--fs-border)] rounded-[10px] border border-[var(--fs-border)] bg-[var(--fs-surface)]">
                {FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-[14px] font-semibold text-[var(--fs-text)] cursor-pointer"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[var(--fs-text-muted)] fs-transition ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          strokeWidth={1.5}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-3.5 text-[13px] text-[var(--fs-text-muted)] leading-relaxed">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Navy 4-Column Portal Footer */}
      <footer className="bg-[var(--fs-navy)] text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 text-[13px]">
            {/* Col 1: Product */}
            <div className="space-y-2.5">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-white/70">
                Product
              </h3>
              <ul className="space-y-1.5 text-white/90">
                <li>
                  <button type="button" onClick={() => onStartApp('upload')} className="hover:underline cursor-pointer">
                    Upload documents
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onStartApp('fields')} className="hover:underline cursor-pointer">
                    Field Explorer
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onStartApp('checklist')} className="hover:underline cursor-pointer">
                    Document Checklist
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onStartApp('eligibility')} className="hover:underline cursor-pointer">
                    Eligibility Checker
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onStartApp('tracker')} className="hover:underline cursor-pointer">
                    Progress &amp; PDF Reports
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 2: Resources */}
            <div className="space-y-2.5">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-white/70">
                Resources
              </h3>
              <ul className="space-y-1.5 text-white/90">
                <li>
                  <a href="#how-it-works" className="hover:underline">
                    How it works
                  </a>
                </li>
                <li>
                  <a href="#languages" className="hover:underline">
                    Supported languages (9)
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:underline">
                    FAQ
                  </a>
                </li>
                <li>
                  <button type="button" onClick={onStartDemo} className="hover:underline cursor-pointer">
                    Sample scholarship form
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 3: Accessibility */}
            <div className="space-y-2.5">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-white/70">
                Accessibility
              </h3>
              <ul className="space-y-1.5 text-white/90">
                <li>
                  <button
                    type="button"
                    onClick={() => onStartApp('privacy')}
                    className="hover:underline cursor-pointer"
                  >
                    Text size &amp; contrast controls
                  </button>
                </li>
                <li className="text-white/75 text-[12px]">
                  Keyboard operable popovers, skip links, and ARIA landmarks enabled.
                </li>
                <li className="text-white/75 text-[12px]">
                  Supports browser text-to-speech and Indic scripts up to 200% zoom.
                </li>
              </ul>
            </div>

            {/* Col 4: Official External Links */}
            <div className="space-y-2.5">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-white/70">
                Official links
              </h3>
              <ul className="space-y-1.5 text-white/90">
                {OFFICIAL_PORTALS.map((portal) => (
                  <li key={portal.domain}>
                    <a
                      href={portal.url}
                      target="_blank"
                      rel="noreferrer"
                      title={`${portal.name} (opens official site)`}
                      className="inline-flex items-center gap-1.5 hover:underline"
                    >
                      <span>{portal.domain}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-white/70" strokeWidth={1.5} />
                      <span className="sr-only">opens official site</span>
                    </a>
                    <span className="ml-1.5 text-[11px] text-white/60">opens official site</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-8 border-t border-white/15 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-white/75">
            <div className="flex items-center gap-3">
              <DecorativeWheelMotif className="h-7 w-7 text-white/30 shrink-0" />
              <p>
                FormSense is an independent assistance tool and is not affiliated with any government department. Always verify requirements on the official portal.
              </p>
            </div>
            <span className="shrink-0 tabular-nums text-white/70">FormSense v1.0.0</span>
          </div>
        </div>
        <TricolorStripe />
      </footer>
    </div>
  );
};
