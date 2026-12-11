import React from 'react';
import {
  Bot,
  CheckSquare,
  FileCheck2,
  FileSearch,
  History,
  Home,
  LayoutDashboard,
  ListChecks,
  Menu,
  Moon,
  Shield,
  Sun,
  UploadCloud,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import type { AppView } from '../types/formsense';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  activeDocName?: string;
  isDemo?: boolean;
  darkMode: boolean;
  onToggleDark: () => void;
  mobileOpen: boolean;
  onSetMobileOpen: (open: boolean) => void;
}

const NAV_ITEMS: { id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload & OCR', icon: UploadCloud },
  { id: 'fields', label: 'Field Explorer', icon: FileSearch },
  { id: 'checklist', label: 'Document Checklist', icon: FileCheck2 },
  { id: 'eligibility', label: 'Eligibility Checker', icon: CheckSquare },
  { id: 'assistant', label: 'FormSense Assistant', icon: Bot },
  { id: 'tracker', label: 'Progress & PDF Report', icon: ListChecks },
  { id: 'history', label: 'Document History', icon: History },
  { id: 'privacy', label: 'Privacy & Accessibility', icon: Shield },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  activeDocName,
  isDemo,
  darkMode,
  onToggleDark,
  mobileOpen,
  onSetMobileOpen,
}) => {
  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <button
            onClick={() => onSelectView('landing')}
            className="text-left cursor-pointer"
            title="Back to Landing Page"
          >
            <Logo />
          </button>
          <button
            onClick={() => onSetMobileOpen(false)}
            className="lg:hidden rounded-lg p-1.5 hover:bg-slate-200/60"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {activeDocName && (
          <div className="rounded-xl border border-blue-200/80 bg-gradient-to-br from-blue-50/90 to-purple-50/90 dark:from-blue-950/50 dark:to-purple-950/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                Active Form
              </span>
              {isDemo && (
                <span className="rounded-full bg-purple-600 px-2 py-0.5 text-[9px] font-bold text-white">
                  DEMO
                </span>
              )}
            </div>
            <p className="mt-1 truncate text-xs font-bold">{activeDocName}</p>
          </div>
        )}

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectView(item.id);
                  onSetMobileOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md shadow-blue-600/20'
                    : 'text-[var(--fs-text-muted)] hover:bg-blue-500/10 hover:text-[var(--fs-text)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[var(--fs-border)] pt-4">
        <button
          onClick={onToggleDark}
          className="flex w-full items-center justify-between rounded-xl fs-card px-3.5 py-2.5 text-xs font-bold hover:border-blue-400 transition cursor-pointer"
        >
          <span className="flex items-center gap-2">
            {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            {darkMode ? 'Light Theme' : 'Dark Theme'}
          </span>
          <span className="text-[10px] text-[var(--fs-text-muted)]">Toggle</span>
        </button>

        <button
          onClick={() => onSelectView('landing')}
          className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--fs-text-muted)] hover:text-blue-600 transition cursor-pointer"
        >
          <Home className="h-3.5 w-3.5" />
          Back to Landing Page
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-[var(--fs-border)] fs-glass px-4 py-3 lg:hidden">
        <Logo compact />
        <span className="text-sm font-extrabold">FormSense</span>
        <button
          onClick={() => onSetMobileOpen(true)}
          className="rounded-xl fs-card p-2"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Desktop Fixed Sidebar */}
      <aside className="no-print hidden lg:block lg:w-72 lg:shrink-0 border-r border-[var(--fs-border)] fs-glass sticky top-0 h-screen overflow-y-auto">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => onSetMobileOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] fs-card h-full overflow-y-auto shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
