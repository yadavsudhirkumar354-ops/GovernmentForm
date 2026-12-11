import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpenCheck,
  Bot,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  FileSearch,
  Globe2,
  GraduationCap,
  HeartHandshake,
  Languages,
  Lock,
  ScanText,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Logo } from './Logo';
import { SUPPORTED_LANGUAGES } from '../types/formsense';

interface LandingPageProps {
  onStartApp: () => void;
  onStartDemo: () => void;
}

const FEATURES = [
  {
    icon: ScanText,
    title: 'Real OCR & PDF Extraction',
    desc: 'Upload PDFs, JPGs, PNGs, or phone scans. PyMuPDF and EasyOCR extract headings, labels, checkboxes, and instructions.',
    accent: 'from-blue-500 to-indigo-600',
  },
  {
    icon: BookOpenCheck,
    title: 'Field-by-Field Plain Language',
    desc: 'Every confusing government term is explained with examples, mandatory indicators, and common mistakes to avoid.',
    accent: 'from-indigo-500 to-purple-600',
  },
  {
    icon: Languages,
    title: '9 Regional Indian Languages',
    desc: 'Switch seamlessly between English, Kannada, Hindi, Tamil, Telugu, Malayalam, Marathi, Bengali, and Gujarati.',
    accent: 'from-purple-500 to-pink-600',
  },
  {
    icon: FileCheck2,
    title: 'Missing Document Detection',
    desc: 'Builds an intelligent checklist strictly from your form instructions—separating required, optional, and missing items.',
    accent: 'from-sky-500 to-blue-600',
  },
  {
    icon: ShieldCheck,
    title: 'Honest Eligibility Guidance',
    desc: 'Compare your details against stated scheme rules without fabricated claims or false guarantees.',
    accent: 'from-emerald-500 to-teal-600',
  },
  {
    icon: Bot,
    title: 'FormSense AI Assistant',
    desc: 'Ask questions grounded directly in your uploaded form and get answers in English or regional languages.',
    accent: 'from-violet-500 to-purple-600',
  },
];

const FAQS = [
  {
    q: 'Does FormSense submit government applications on my behalf?',
    a: 'No. FormSense is an understanding, preparation, and guidance assistant. It helps you decode every field, prepare missing documents, and verify readiness so you can submit accurately on official portals yourself.',
  },
  {
    q: 'How is my sensitive document data handled?',
    a: 'Documents are validated and processed transiently in memory for OCR and analysis. FormSense never uses your documents for AI model training, avoids unnecessary server logging, and lets you wipe your local session history anytime.',
  },
  {
    q: 'What happens if my scanned form is blurry or unreadable?',
    a: 'FormSense checks actual OCR character yield and confidence scores. If a scan is too blurry or dark, it alerts you honestly and asks for a clearer upload rather than guessing or fabricating field meanings.',
  },
  {
    q: 'Can I test FormSense without uploading personal documents first?',
    a: 'Yes! Click "Try Demo Mode" to load a sample Post-Matric Scholarship form complete with OCR preview, English & Kannada explanations, document checklist, eligibility checker, AI chatbot, and PDF report download.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onStartApp, onStartDemo }) => {
  const [audienceTab, setAudienceTab] = useState<'students' | 'parents' | 'citizens'>('students');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const audienceContent = {
    students: {
      title: 'Built for First-Generation & Scholarship Applicants',
      points: [
        'Understand complex scholarship columns like AISHE/DISE codes, RD numbers, and Aadhaar-seeded DBT accounts.',
        'Check minimum marks and annual income thresholds before waiting in queues.',
        'Keep every required certificate—marksheet, bonafide, income, caste—organized in one checklist.',
      ],
      badge: 'Post-Matric, Merit & Fellowship Forms',
    },
    parents: {
      title: 'Clear Regional Language Guidance for Families',
      points: [
        'Read every form field in Kannada, Hindi, Tamil, Telugu, Malayalam, Marathi, Bengali, or Gujarati.',
        'Hear explanations read aloud using built-in Text-to-Speech and large accessible font sizes.',
        'Avoid rejections caused by writing monthly salary instead of annual income or mismatched Aadhaar names.',
      ],
      badge: 'Family-Friendly Accessibility',
    },
    citizens: {
      title: 'Confidence Across Welfare, Ration, Pension & Municipal Forms',
      points: [
        'Scan paper forms from local offices with your phone camera and verify the extracted text instantly.',
        'Know which attachments are genuinely mandatory versus conditional ("only if applicable").',
        'Export a clean printable PDF summary to carry to CSC / Seva Kendra counters.',
      ],
      badge: 'Public Schemes & Official Applications',
    },
  }[audienceTab];

  return (
    <div className="min-h-screen fs-gradient-bg">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 fs-glass border-b border-[var(--fs-border)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm font-semibold text-[var(--fs-text-muted)] md:flex">
            <a href="#how-it-works" className="hover:text-blue-600 transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-blue-600 transition-colors">
              Features
            </a>
            <a href="#languages" className="hover:text-blue-600 transition-colors">
              Languages
            </a>
            <a href="#faq" className="hover:text-blue-600 transition-colors">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <button
              onClick={onStartDemo}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-purple-300/70 bg-purple-50/80 px-3.5 py-2 text-xs font-bold text-purple-700 hover:bg-purple-100 transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Try Demo Form
            </button>
            <button
              onClick={onStartApp}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:opacity-95 transition cursor-pointer"
            >
              Open Dashboard
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-20 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/90 px-3.5 py-1.5 text-xs font-bold text-blue-700">
              <Sparkles className="h-3.5 w-3.5 text-purple-600" />
              AI-Powered Government & Scholarship Form Assistant
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.35rem] lg:leading-[1.1]">
              Government Forms Made{' '}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Simple for Everyone.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--fs-text-muted)] sm:text-lg">
              Upload any PDF, image, or scanned government or scholarship form. FormSense reads every line using real OCR, explains each field in plain language and 9 Indian regional languages, detects missing documents, and helps you prepare with confidence.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                onClick={onStartApp}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-600/25 hover:scale-[1.01] transition cursor-pointer"
              >
                Start Understanding Forms
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-2xl fs-glass px-5 py-3.5 text-sm font-bold text-[var(--fs-text)] hover:border-blue-400 transition"
              >
                Explore Features
              </a>
              <button
                onClick={onStartDemo}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-bold text-purple-700 dark:text-purple-300 hover:underline cursor-pointer"
              >
                Launch Scholarship Demo
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs font-semibold text-[var(--fs-text-muted)]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                PDF, JPG & PNG OCR
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-blue-500" />
                9 Regional Languages
              </span>
              <span className="flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-purple-500" />
                Privacy-First Processing
              </span>
            </div>
          </motion.div>

          {/* Animated Document Scanning Illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-3xl fs-glass p-5 sm:p-6 shadow-2xl shadow-indigo-900/10 overflow-hidden">
              <div className="flex items-center justify-between border-b border-[var(--fs-border)] pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-bold text-[var(--fs-text-muted)]">
                    Post_Matric_Scholarship_Form.pdf — Live AI Breakdown
                  </span>
                </div>
                <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                  OCR Active
                </span>
              </div>

              <div className="relative rounded-2xl border border-blue-200/70 bg-white/95 dark:bg-slate-900/90 p-4 space-y-3 overflow-hidden">
                {/* Animated Scanning Beam */}
                <motion.div
                  animate={{ y: [0, 210, 0] }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent shadow-[0_0_18px_rgba(59,130,246,0.9)]"
                />

                <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-blue-600">
                        Original Field
                      </span>
                      <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                        Mandatory
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                      Annual Family Income (in INR)*
                    </p>
                  </div>
                  <FileSearch className="h-5 w-5 text-indigo-500 shrink-0" />
                </div>

                <div className="rounded-xl bg-blue-50/90 dark:bg-blue-950/40 p-3 border border-blue-200/60">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                    Simple English
                  </p>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 mt-0.5">
                    Enter the total yearly income of your family from your official Income Certificate.
                  </p>
                </div>

                <div className="rounded-xl bg-purple-50/90 dark:bg-purple-950/40 p-3 border border-purple-200/60">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                    Kannada (ಕನ್ನಡ)
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 mt-0.5">
                    ನಿಮ್ಮ ಕುಟುಂಬದ ಒಂದು ವರ್ಷದ ಒಟ್ಟು ಆದಾಯವನ್ನು ಇಲ್ಲಿ ನಮೂದಿಸಿ.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 border border-amber-200">
                    Missing Check: Income Certificate & Bank Passbook detected
                  </span>
                  <span className="font-bold text-indigo-600">Step 3 of 6 • 50% Ready</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
            Simple 4-Step Workflow
          </span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">How FormSense Works</h2>
          <p className="mt-2 text-sm text-[var(--fs-text-muted)]">
            From confusing scanned paperwork to clear instructions, checklists, and downloadable guides in seconds.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01',
              title: 'Upload PDF or Photo',
              desc: 'Drag and drop any PDF, JPG, PNG, or scanned form. Clear validation checks quality automatically.',
            },
            {
              step: '02',
              title: 'OCR Reads Every Section',
              desc: 'PyMuPDF and EasyOCR extract headings, labels, checkboxes, and rules for your verification.',
            },
            {
              step: '03',
              title: 'Explain & Translate',
              desc: 'View simple English, Kannada, and 7 other regional language guides with examples and mistakes to avoid.',
            },
            {
              step: '04',
              title: 'Check Docs & Export PDF',
              desc: 'Track missing documents, compare stated eligibility criteria, ask the AI assistant, and print your PDF guide.',
            },
          ].map((item) => (
            <div key={item.step} className="fs-card rounded-2xl p-6 shadow-sm hover:shadow-md transition">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-sm font-extrabold text-white">
                {item.step}
              </div>
              <h3 className="mt-4 text-base font-bold">{item.title}</h3>
              <p className="mt-2 text-sm text-[var(--fs-text-muted)] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-purple-600">
            Capabilities
          </span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
            Everything Needed to Fill Official Forms Correctly
          </h2>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="fs-glass rounded-2xl p-6 hover:-translate-y-0.5 transition">
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${f.accent} text-white shadow-md`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
                <p className="mt-2 text-sm text-[var(--fs-text-muted)] leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supported Languages */}
      <section id="languages" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="fs-glass rounded-3xl p-8 sm:p-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-blue-600">
                <Globe2 className="h-4 w-4" /> Inclusive Multilingual Support
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold">
                9 Languages with Preserved Official Terms
              </h2>
            </div>
            <p className="max-w-md text-sm text-[var(--fs-text-muted)]">
              Translations keep essential government terms like Aadhaar, IFSC, DBT, and RD Number visible alongside regional scripts so nothing gets lost in translation.
            </p>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-3 lg:grid-cols-3">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <div
                key={lang.code}
                className="fs-card rounded-xl p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold">{lang.name}</p>
                  <p className="text-xs text-[var(--fs-text-muted)] mt-0.5">{lang.sample}</p>
                </div>
                <span className="rounded-lg bg-indigo-50 dark:bg-indigo-950/60 px-3 py-1.5 text-sm font-bold text-indigo-700 dark:text-indigo-300">
                  {lang.native}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits for Students, Parents, Citizens */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold">Designed for Real People</h2>
          <div className="mt-5 inline-flex rounded-2xl fs-glass p-1.5 gap-1">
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
                  onClick={() => setAudienceTab(tab.id as 'students' | 'parents' | 'citizens')}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow'
                      : 'text-[var(--fs-text-muted)] hover:text-[var(--fs-text)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="fs-card rounded-3xl p-8 shadow-sm max-w-4xl mx-auto">
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            {audienceContent.badge}
          </span>
          <h3 className="mt-3 text-2xl font-extrabold">{audienceContent.title}</h3>
          <ul className="mt-5 space-y-3">
            {audienceContent.points.map((pt) => (
              <li key={pt} className="flex items-start gap-3 text-sm sm:text-base text-[var(--fs-text-muted)]">
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Illustrative Demo Statistics & Sample Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-extrabold">Illustrative Demo Metrics</h2>
            <p className="text-xs text-[var(--fs-text-muted)]">
              Clearly labelled sample statistics illustrating target citizen impact during demonstration.
            </p>
          </div>
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            Illustrative Demo Statistics
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { value: '9', label: 'Regional & English Languages Supported (Live)' },
            { value: '6 Steps', label: 'Guided Application Readiness Tracker (Live)' },
            { value: '~65%', label: 'Illustrative Demo: Time Saved Preparing Forms' },
            { value: '3x', label: 'Illustrative Demo: Fewer Missing Document Trips' },
          ].map((stat) => (
            <div key={stat.label} className="fs-glass rounded-2xl p-5">
              <p className="text-3xl font-extrabold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                {stat.value}
              </p>
              <p className="mt-1.5 text-xs font-semibold text-[var(--fs-text-muted)]">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Sample Testimonials */}
        <div className="mt-14 mb-6 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-extrabold">Sample User Stories</h2>
          <span className="rounded-full border border-purple-300 bg-purple-50 px-3 py-1 text-xs font-bold text-purple-800">
            Sample Content (Demo)
          </span>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              quote:
                '"Seeing Annual Family Income and RD Number explained in Kannada saved me from entering the wrong receipt number on my scholarship form."',
              author: 'Kavya N. — Sample B.Sc. Student Persona',
            },
            {
              quote:
                '"The missing document checklist showed us right away that Caste Certificate was only needed for reserved categories, not every applicant."',
              author: 'Ramesh K. — Sample Parent Persona',
            },
            {
              quote:
                '"Printing the FormSense summary PDF made it easy to verify every attachment before visiting the verification counter."',
              author: 'Meena S. — Sample Citizen Persona',
            },
          ].map((t) => (
            <div key={t.author} className="fs-card rounded-2xl p-6 flex flex-col justify-between">
              <p className="text-sm italic text-[var(--fs-text-muted)] leading-relaxed">{t.quote}</p>
              <p className="mt-4 text-xs font-bold text-indigo-600">{t.author}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center text-3xl font-extrabold mb-8">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="fs-card rounded-2xl overflow-hidden">
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left font-bold text-sm sm:text-base cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-[var(--fs-text-muted)] leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--fs-border)] fs-glass mt-10">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <Logo />
            <p className="mt-3 max-w-md text-xs text-[var(--fs-text-muted)]">
              FormSense is an educational & citizen-assistance tool. It does not guarantee scheme approval or submit government applications automatically.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={onStartDemo}
              className="rounded-xl border border-purple-300 px-4 py-2 text-xs font-bold text-purple-700 hover:bg-purple-50 cursor-pointer"
            >
              Try Demo Mode
            </button>
            <button
              onClick={onStartApp}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Launch Workspace
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
