import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  FileSearch,
  Globe2,
  GraduationCap,
  HeartHandshake,
  Languages,
  Lock,
  MessageSquare,
  ScanText,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../types/formsense';
import { Logo } from './Logo';
import { Badge, Button, Card } from './ui';

interface LandingPageProps {
  onStartApp: () => void;
  onStartDemo: () => void;
}

const FEATURES = [
  {
    icon: ScanText,
    title: 'OCR & PDF text extraction',
    desc: 'Upload PDFs, JPGs, PNGs, or phone scans. Extracts headings, labels, checkboxes, and stated instructions.',
  },
  {
    icon: BookOpenCheck,
    title: 'Field-by-field plain language',
    desc: 'Every official term is broken down with examples, required indicators, and common mistakes to avoid.',
  },
  {
    icon: Languages,
    title: '9 regional Indian languages',
    desc: 'Switch between English, Kannada, Hindi, Tamil, Telugu, Malayalam, Marathi, Bengali, and Gujarati.',
  },
  {
    icon: FileCheck2,
    title: 'Missing document checklist',
    desc: 'Builds a checklist strictly from the form instructions, separating required, optional, and missing items.',
  },
  {
    icon: ShieldCheck,
    title: 'Honest eligibility guidance',
    desc: 'Compare your details against stated scheme criteria without fabricated rules or false guarantees.',
  },
  {
    icon: MessageSquare,
    title: 'FormSense Assistant',
    desc: 'Ask questions grounded directly in your uploaded document in English or Kannada.',
  },
];

const FAQS = [
  {
    q: 'Does FormSense submit government applications on my behalf?',
    a: 'No. FormSense is a preparation and understanding tool. It helps you review every field, prepare missing documents, and verify readiness before you submit directly on official portals.',
  },
  {
    q: 'How is my document data handled?',
    a: 'Documents are validated and processed transiently for OCR and analysis. FormSense never uses uploaded forms for model training and lets you delete saved history anytime.',
  },
  {
    q: 'What happens if a scanned form is blurry or unreadable?',
    a: 'FormSense checks actual OCR character yield and confidence scores. If a scan is unreadable, it alerts you and asks for a clearer upload rather than guessing hidden text.',
  },
  {
    q: 'Can I test FormSense without uploading personal documents first?',
    a: 'Yes. Select "Try sample application" to open a sample scholarship form with OCR preview, English & Kannada explanations, checklist, eligibility checker, assistant, and PDF report.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onStartApp, onStartDemo }) => {
  const [audienceTab, setAudienceTab] = useState<'students' | 'parents' | 'citizens'>('students');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const audienceContent = {
    students: {
      title: 'Built for scholarship and college applicants',
      points: [
        'Understand technical columns such as AISHE/DISE codes, RD numbers, and Aadhaar-seeded DBT accounts.',
        'Check minimum marks and annual family income thresholds before starting your application.',
        'Track marksheets, bonafide certificates, income, and caste proofs in one checklist.',
      ],
      badge: 'Post-Matric & Merit Forms',
    },
    parents: {
      title: 'Clear regional language guidance for families',
      points: [
        'Read every form field in Kannada, Hindi, Tamil, Telugu, Malayalam, Marathi, Bengali, or Gujarati.',
        'Listen to explanations with built-in Text-to-Speech and adjustable text sizes.',
        'Avoid common errors such as entering monthly salary instead of annual family income.',
      ],
      badge: 'Family Accessibility',
    },
    citizens: {
      title: 'Confidence across welfare, ration, and municipal forms',
      points: [
        'Scan paper forms from local offices and verify the extracted text before completing columns.',
        'See which attachments are genuinely required versus conditional ("only if applicable").',
        'Export a clean printable PDF summary for verification counters.',
      ],
      badge: 'Public Services & Schemes',
    },
  }[audienceTab];

  return (
    <div className="min-h-screen bg-[var(--fs-bg)] text-[var(--fs-text)]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--fs-border)] bg-[var(--fs-surface)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Logo />
          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-6 text-[13px] font-medium text-[var(--fs-text-muted)] md:flex"
          >
            <a href="#how-it-works" className="hover:text-[var(--fs-text)] fs-transition">
              How it works
            </a>
            <a href="#features" className="hover:text-[var(--fs-text)] fs-transition">
              Features
            </a>
            <a href="#languages" className="hover:text-[var(--fs-text)] fs-transition">
              Languages
            </a>
            <a href="#faq" className="hover:text-[var(--fs-text)] fs-transition">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onStartDemo} className="hidden sm:inline-flex">
              Try sample application
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />}
              onClick={onStartApp}
            >
              Open workspace
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <Badge variant="info">Government &amp; Scholarship Form Assistant</Badge>

            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[40px] lg:leading-[1.15] text-[var(--fs-text)]">
              Government Forms Made Simple for Everyone.
            </h1>

            <p className="max-w-xl text-[15px] leading-relaxed text-[var(--fs-text-muted)]">
              Upload any PDF, image, or scanned application form. FormSense extracts every field, explains it in plain English and 9 Indian regional languages, identifies missing documents, and helps you prepare accurately.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                variant="primary"
                icon={<ArrowRight className="h-4 w-4" strokeWidth={1.5} />}
                onClick={onStartApp}
              >
                Start Understanding Forms
              </Button>
              <a
                href="#features"
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--fs-border-strong)] bg-[var(--fs-surface)] px-3.5 text-[14px] font-medium text-[var(--fs-text)] hover:bg-[var(--fs-surface-subtle)] fs-transition"
              >
                Explore Features
              </a>
              <button
                type="button"
                onClick={onStartDemo}
                className="px-2 py-1 text-[13px] font-medium text-[var(--fs-primary)] hover:underline cursor-pointer"
              >
                Try sample scholarship form
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2 text-[12px] text-[var(--fs-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[var(--fs-success-text)]" strokeWidth={1.5} />
                PDF, JPG &amp; PNG OCR
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[var(--fs-primary)]" strokeWidth={1.5} />
                Kannada &amp; 8 regional languages
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-[var(--fs-text-muted)]" strokeWidth={1.5} />
                Privacy-first processing
              </span>
            </div>
          </div>

          {/* Utilitarian Document Breakdown Preview */}
          <div className="lg:col-span-6">
            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--fs-border)] pb-3">
                <span className="text-[12px] font-medium text-[var(--fs-text-muted)]">
                  Sample breakdown · Post_Matric_Scholarship_Form.pdf
                </span>
                <Badge variant="info">OCR verified</Badge>
              </div>

              <div className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-3.5 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fs-text-muted)]">
                      Original field
                    </span>
                    <Badge variant="danger">Required</Badge>
                  </div>
                  <p className="mt-1 text-[14px] font-semibold text-[var(--fs-text)]">
                    Annual Family Income (in INR)*
                  </p>
                </div>
                <FileSearch className="h-4 w-4 text-[var(--fs-text-muted)] shrink-0 mt-1" strokeWidth={1.5} />
              </div>

              <div className="rounded-lg border border-[var(--fs-border)] p-3.5 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fs-text-muted)]">
                  Plain English
                </p>
                <p className="text-[13px] text-[var(--fs-text)]">
                  Enter the total yearly income of your family as stated on your official Income Certificate.
                </p>
              </div>

              <div className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-primary-tint)] p-3.5 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fs-primary-tint-text)]">
                  Kannada (ಕನ್ನಡ)
                </p>
                <p className="text-[13px] text-[var(--fs-text)]">
                  ನಿಮ್ಮ ಕುಟುಂಬದ ಒಂದು ವರ್ಷದ ಒಟ್ಟು ಆದಾಯವನ್ನು ಇಲ್ಲಿ ನಮೂದಿಸಿ.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px] text-[var(--fs-text-muted)]">
                <span>Checklist: Income Certificate &amp; Bank Passbook detected</span>
                <span className="font-medium text-[var(--fs-text)]">Step 3 of 6</span>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-[var(--fs-border)] bg-[var(--fs-surface)]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="max-w-xl mb-8">
            <h2 className="text-[22px] font-semibold tracking-tight text-[var(--fs-text)]">
              How FormSense works
            </h2>
            <p className="mt-1 text-[14px] text-[var(--fs-text-muted)]">
              A four-step workflow from scanned paperwork to clear instructions and downloadable reports.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Upload PDF or photo',
                desc: 'Upload any PDF, JPG, PNG, or scanned form with automatic file validation.',
              },
              {
                step: '02',
                title: 'Extract & verify text',
                desc: 'OCR extracts headings, labels, checkboxes, and rules for your verification.',
              },
              {
                step: '03',
                title: 'Understand & translate',
                desc: 'Read plain English, Kannada, and 7 other regional translations with examples.',
              },
              {
                step: '04',
                title: 'Check docs & export PDF',
                desc: 'Track missing attachments, check stated criteria, and print your PDF summary.',
              },
            ].map((item) => (
              <Card key={item.step} padding="md" className="space-y-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[var(--fs-primary-tint)] text-[12px] font-semibold text-[var(--fs-primary-tint-text)]">
                  {item.step}
                </span>
                <h3 className="text-[15px] font-semibold text-[var(--fs-text)]">{item.title}</h3>
                <p className="text-[13px] text-[var(--fs-text-muted)] leading-relaxed">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="max-w-xl mb-8">
          <h2 className="text-[22px] font-semibold tracking-tight text-[var(--fs-text)]">
            Capabilities built for clarity
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title} padding="md" className="space-y-2.5">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] text-[var(--fs-primary)]">
                  <Icon className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <h3 className="text-[15px] font-semibold text-[var(--fs-text)]">{f.title}</h3>
                <p className="text-[13px] text-[var(--fs-text-muted)] leading-relaxed">{f.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Supported Languages */}
      <section id="languages" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Card padding="lg" className="space-y-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--fs-primary)]">
                <Globe2 className="h-4 w-4" strokeWidth={1.5} />
                <span>Multilingual guidance</span>
              </div>
              <h2 className="mt-1 text-[22px] font-semibold text-[var(--fs-text)]">
                9 languages with preserved official terms
              </h2>
            </div>
            <p className="max-w-md text-[13px] text-[var(--fs-text-muted)]">
              Translations preserve terms such as Aadhaar, IFSC, DBT, and RD Number alongside regional scripts.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <div
                key={lang.code}
                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] px-3.5 py-2.5"
              >
                <div>
                  <p className="text-[13px] font-semibold text-[var(--fs-text)]">{lang.name}</p>
                  <p className="text-[12px] text-[var(--fs-text-muted)]">{lang.sample}</p>
                </div>
                <Badge variant="info">{lang.native}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Audience Benefits */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-5">
          <h2 className="text-[22px] font-semibold text-[var(--fs-text)]">
            Designed for every applicant
          </h2>
          <div className="inline-flex rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] p-1 gap-1">
            {[
              { id: 'students', label: 'Students', icon: GraduationCap },
              { id: 'parents', label: 'Parents', icon: HeartHandshake },
              { id: 'citizens', label: 'Citizens', icon: Users },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = audienceTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAudienceTab(tab.id as 'students' | 'parents' | 'citizens')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium fs-transition cursor-pointer ${
                    active
                      ? 'bg-[var(--fs-primary-tint)] text-[var(--fs-primary-tint-text)]'
                      : 'text-[var(--fs-text-muted)] hover:text-[var(--fs-text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <Card padding="lg" className="space-y-3">
          <Badge variant="neutral">{audienceContent.badge}</Badge>
          <h3 className="text-[18px] font-semibold text-[var(--fs-text)]">{audienceContent.title}</h3>
          <ul className="space-y-2 pt-1">
            {audienceContent.points.map((pt) => (
              <li key={pt} className="flex items-start gap-2.5 text-[14px] text-[var(--fs-text-muted)]">
                <CheckCircle2 className="h-4 w-4 text-[var(--fs-success-text)] shrink-0 mt-1" strokeWidth={1.5} />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/* Illustrative Demo Metrics & Sample Stories */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-10">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[20px] font-semibold text-[var(--fs-text)]">
                Illustrative demo metrics
              </h2>
              <p className="text-[12px] text-[var(--fs-text-muted)]">
                Clearly labelled sample figures alongside live platform capabilities.
              </p>
            </div>
            <Badge variant="warning">Illustrative demo data</Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { value: '9', label: 'Supported languages (live)' },
              { value: '6 steps', label: 'Application readiness tracker (live)' },
              { value: '~65%', label: 'Illustrative sample: time saved preparing forms' },
              { value: '3x', label: 'Illustrative sample: fewer missing document trips' },
            ].map((stat) => (
              <Card key={stat.label} padding="sm" className="space-y-1">
                <p className="text-[24px] font-semibold text-[var(--fs-primary-strong)]">
                  {stat.value}
                </p>
                <p className="text-[12px] text-[var(--fs-text-muted)]">{stat.label}</p>
              </Card>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[20px] font-semibold text-[var(--fs-text)]">
              Sample user stories
            </h2>
            <Badge variant="neutral">Sample content (demo)</Badge>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                quote:
                  '"Seeing Annual Family Income and RD Number explained in Kannada saved me from entering the wrong receipt number."',
                author: 'Kavya N. — Sample B.Sc. student persona',
              },
              {
                quote:
                  '"The checklist showed immediately that a Caste Certificate is only required for reserved categories."',
                author: 'Ramesh K. — Sample parent persona',
              },
              {
                quote:
                  '"Printing the summary PDF helped us verify every attachment before visiting the verification counter."',
                author: 'Meena S. — Sample citizen persona',
              },
            ].map((t) => (
              <Card key={t.author} padding="md" className="flex flex-col justify-between gap-3">
                <p className="text-[13px] text-[var(--fs-text-muted)] leading-relaxed">{t.quote}</p>
                <p className="text-[12px] font-medium text-[var(--fs-text)]">{t.author}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h2 className="text-[22px] font-semibold text-[var(--fs-text)] mb-6">
          Frequently asked questions
        </h2>
        <div className="divide-y divide-[var(--fs-border)] rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)]">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-[14px] font-semibold text-[var(--fs-text)] cursor-pointer"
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
                  <div className="px-5 pb-4 text-[13px] text-[var(--fs-text-muted)] leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--fs-border)] bg-[var(--fs-surface)]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <Logo />
            <p className="mt-2.5 max-w-md text-[12px] text-[var(--fs-text-muted)]">
              FormSense is a guidance tool. It does not guarantee scheme approval or submit government applications automatically.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={onStartDemo}>
              Try sample application
            </Button>
            <Button variant="primary" size="sm" onClick={onStartApp}>
              Open workspace
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
};
