import React from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ArrowLeft,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  FileSearch,
  History,
  LayoutDashboard,
  ListChecks,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Monitor,
  Moon,
  Shield,
  Sun,
  UploadCloud,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import type { AppView } from '../types/formsense';

export type ThemePreference = 'light' | 'dark' | 'system';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeDocName?: string;
  isDemo?: boolean;
  themePreference: ThemePreference;
  onChangeTheme: (mode: ThemePreference) => void;
  user: User | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  mobileOpen: boolean;
  onSetMobileOpen: (open: boolean) => void;
}

export const NAV_GROUPS: {
  group: string;
  items: {
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }[];
}[] = [
  {
    group: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
      { id: 'upload', label: 'Upload Documents', icon: UploadCloud },
      { id: 'fields', label: 'Field Explorer', icon: FileSearch },
      { id: 'checklist', label: 'Document Checklist', icon: FileCheck2 },
      { id: 'eligibility', label: 'Eligibility Checker', icon: CheckSquare },
    ],
  },
  {
    group: 'Assistant',
    items: [{ id: 'assistant', label: 'FormSense Assistant', icon: MessageSquare }],
  },
  {
    group: 'Insights',
    items: [
      { id: 'tracker', label: 'Progress & Reports', icon: ListChecks },
      { id: 'history', label: 'Document History', icon: History },
    ],
  },
  {
    group: 'Settings',
    items: [{ id: 'privacy', label: 'Privacy & Accessibility', icon: Shield }],
  },
];

export const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function getInitials(user: User): string {
  const name = (user.user_metadata?.full_name as string | undefined) || user.email || 'U';
  const parts = name.trim().split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  activeDocName,
  isDemo,
  themePreference,
  onChangeTheme,
  user,
  onOpenAuth,
  onSignOut,
  mobileOpen,
  onSetMobileOpen,
}) => {
  const renderNav = (isMobileDrawer = false) => {
    const isCollapsed = !isMobileDrawer && collapsed;

    return (
      <div className="flex h-full flex-col justify-between bg-[var(--fs-surface)]">
        {/* Top Brand & Collapse Toggle */}
        <div className="space-y-4 p-3">
          <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
            <button
              type="button"
              onClick={() => {
                onSelectView('dashboard');
                onSetMobileOpen(false);
              }}
              className="min-w-0 text-left cursor-pointer"
              title="FormSense Overview"
            >
              <Logo collapsed={isCollapsed} />
            </button>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={() => onSetMobileOpen(false)}
                className="rounded-lg p-1.5 text-[var(--fs-text-muted)] hover:bg-[var(--fs-surface-subtle)] cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="rounded-lg p-1.5 text-[var(--fs-text-muted)] hover:bg-[var(--fs-surface-subtle)] hover:text-[var(--fs-text)] fs-transition cursor-pointer shrink-0"
                aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {isCollapsed ? (
                  <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                ) : (
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                )}
              </button>
            )}
          </div>

          {/* Active Document Context */}
          {activeDocName && !isCollapsed && (
            <div className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[var(--fs-text-muted)]">
                  Active form
                </span>
                {isDemo && (
                  <span className="rounded px-1.5 py-0.5 text-[10px] font-medium bg-[var(--fs-primary-tint)] text-[var(--fs-primary-tint-text)]">
                    Sample
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[12px] font-medium text-[var(--fs-text)]">
                {activeDocName}
              </p>
            </div>
          )}

          {/* Grouped Navigation */}
          <nav aria-label="Workspace navigation" className="space-y-3">
            {NAV_GROUPS.map((grp) => (
              <div key={grp.group} className="space-y-0.5">
                {!isCollapsed && (
                  <p className="px-2.5 pb-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--fs-text-muted)]">
                    {grp.group}
                  </p>
                )}
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectView(item.id);
                        onSetMobileOpen(false);
                      }}
                      title={isCollapsed ? item.label : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={`relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium fs-transition cursor-pointer ${
                        isCollapsed ? 'justify-center' : ''
                      } ${
                        active
                          ? 'bg-[var(--fs-primary-tint)] text-[var(--fs-primary-tint-text)] font-semibold'
                          : 'text-[var(--fs-text-muted)] hover:bg-[var(--fs-surface-subtle)] hover:text-[var(--fs-text)]'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1 bottom-1 w-[3px] rounded-r bg-[var(--fs-primary)]"
                        />
                      )}
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-[var(--fs-border)] p-3 space-y-2">
          {!isCollapsed ? (
            <div
              role="group"
              aria-label="Theme preference"
              className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-subtle)] p-1"
            >
              {(
                [
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'System', icon: Monitor },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = themePreference === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTheme(opt.id)}
                    aria-pressed={active}
                    className={`flex items-center justify-center gap-1 rounded-md py-1 text-[11px] font-medium fs-transition cursor-pointer ${
                      active
                        ? 'bg-[var(--fs-surface)] text-[var(--fs-text)] border border-[var(--fs-border)]'
                        : 'text-[var(--fs-text-muted)] hover:text-[var(--fs-text)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <button
              type="button"
              onClick={() =>
                onChangeTheme(
                  themePreference === 'light'
                    ? 'dark'
                    : themePreference === 'dark'
                    ? 'system'
                    : 'light'
                )
              }
              title={`Theme: ${themePreference} (click to cycle)`}
              aria-label={`Theme: ${themePreference}`}
              className="flex w-full items-center justify-center rounded-lg border border-[var(--fs-border)] p-2 text-[var(--fs-text-muted)] hover:text-[var(--fs-text)] cursor-pointer"
            >
              {themePreference === 'dark' ? (
                <Moon className="h-4 w-4" strokeWidth={1.5} />
              ) : themePreference === 'system' ? (
                <Monitor className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Sun className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>
          )}

          {user ? (
            <div
              className={`flex items-center gap-2 rounded-lg border border-[var(--fs-border)] p-2 ${
                isCollapsed ? 'justify-center' : 'justify-between'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--fs-primary-tint)] text-[11px] font-semibold text-[var(--fs-primary-tint-text)]">
                  {getInitials(user)}
                </div>
                {!isCollapsed && (
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium text-[var(--fs-text)]">
                      {(user.user_metadata?.full_name as string | undefined) ||
                        user.email?.split('@')[0] ||
                        'Account'}
                    </p>
                    <p className="truncate text-[11px] text-[var(--fs-text-muted)]">{user.email}</p>
                  </div>
                )}
              </div>
              {!isCollapsed && (
                <button
                  type="button"
                  onClick={onSignOut}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-md p-1.5 text-[var(--fs-text-muted)] hover:bg-[var(--fs-surface-subtle)] hover:text-[var(--fs-text)] cursor-pointer shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              title="Sign in"
              className={`flex w-full items-center gap-2 rounded-lg border border-[var(--fs-border)] px-2.5 py-2 text-[13px] font-medium text-[var(--fs-text)] hover:bg-[var(--fs-surface-subtle)] fs-transition cursor-pointer ${
                isCollapsed ? 'justify-center' : ''
              }`}
            >
              <LogIn className="h-4 w-4 shrink-0 text-[var(--fs-text-muted)]" strokeWidth={1.5} />
              {!isCollapsed && <span>Sign in</span>}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onSelectView('landing');
              onSetMobileOpen(false);
            }}
            title={isCollapsed ? 'Back to landing page' : undefined}
            className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] text-[var(--fs-text-muted)] hover:text-[var(--fs-text)] fs-transition cursor-pointer ${
              isCollapsed ? 'justify-center' : ''
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            {!isCollapsed && <span>Back to landing page</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-[var(--fs-border)] bg-[var(--fs-surface)] px-4 py-2.5 lg:hidden">
        <button
          type="button"
          onClick={() => onSetMobileOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--fs-border)] p-1.5 text-[var(--fs-text)] cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" strokeWidth={1.5} />
        </button>
        <Logo hideTagline />
        <div className="w-8" aria-hidden="true" />
      </div>

      <aside
        className={`no-print hidden lg:block shrink-0 border-r border-[var(--fs-border)] bg-[var(--fs-surface)] sticky top-0 h-[calc(100vh-35px)] overflow-y-auto fs-transition ${
          collapsed ? 'w-[64px]' : 'w-[240px]'
        }`}
      >
        {renderNav(false)}
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => onSetMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[240px] max-w-[85vw] h-full overflow-y-auto border-r border-[var(--fs-border)] bg-[var(--fs-surface)]">
            {renderNav(true)}
          </aside>
        </div>
      )}
    </>
  );
};
