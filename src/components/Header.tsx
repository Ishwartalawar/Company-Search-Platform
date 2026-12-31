import React from 'react';
import { Building2, Clock, Home, Layers, Sparkles, Zap } from 'lucide-react';

export type ActivePage = 'home' | 'search' | 'lookup' | 'assistant' | 'recent' | 'twins';

interface HeaderProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  totalCount: number;
  recentCount: number;
  twinGroupCount: number;
  onResetHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activePage,
  onNavigate,
  totalCount,
  recentCount,
  twinGroupCount,
  onResetHome,
}) => {
  const navItems: Array<{
    id: ActivePage;
    label: string;
    shortLabel?: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'home', label: 'Home', icon: <Home className="h-4 w-4" /> },
    { id: 'search', label: 'Company Search', shortLabel: 'Search', icon: <Building2 className="h-4 w-4" /> },
    { id: 'lookup', label: 'Quick Lookup', shortLabel: 'Lookup', icon: <Zap className="h-4 w-4" /> },
    { id: 'assistant', label: 'AI Assistant', shortLabel: 'AI', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'recent', label: 'Recent', icon: <Clock className="h-4 w-4" />, badge: recentCount || undefined },
    { id: 'twins', label: 'Similar Names', shortLabel: 'Twins', icon: <Layers className="h-4 w-4" />, badge: twinGroupCount || undefined },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="h-[3px] w-full bg-gradient-to-r from-brand-700 via-brand-500 to-fuchsia-500" aria-hidden="true" />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-4 lg:gap-6">
          <button
            type="button"
            onClick={onResetHome}
            className="flex shrink-0 items-center gap-2.5 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            aria-label="FileSure Home"
          >
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="7" height="7" rx="1.5" fill="#7C3AED" />
              <rect x="11" y="2" width="7" height="7" rx="1.5" fill="#A855F7" />
              <rect x="20" y="2" width="6" height="7" rx="1.5" fill="#7C3AED" opacity="0.35" />
              <rect x="2" y="11" width="16" height="6" rx="1.5" fill="#6D28D9" />
              <rect x="20" y="11" width="6" height="15" rx="1.5" fill="#7C3AED" opacity="0.72" />
              <rect x="2" y="19" width="7" height="7" rx="1.5" fill="#A855F7" />
              <rect x="11" y="19" width="7" height="7" rx="1.5" fill="#7C3AED" opacity="0.45" />
            </svg>
            <div className="leading-tight">
              <div className="text-base font-bold tracking-wide text-ink-900">FILESURE</div>
              <div className="hidden text-[10px] font-medium uppercase tracking-wider text-ink-400 sm:block">
                Company Intelligence
              </div>
            </div>
          </button>

          <nav className="flex items-center gap-0.5 overflow-x-auto sm:gap-1" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors sm:px-3 sm:text-sm ${
                    active
                      ? 'bg-brand-50 text-brand-700 font-semibold'
                      : 'text-ink-600 hover:bg-slate-100 hover:text-ink-900'
                  }`}
                >
                  {item.icon}
                  <span className="hidden lg:inline">{item.label}</span>
                  <span className="lg:hidden">{item.shortLabel ?? item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`hidden rounded-full px-1.5 py-0.5 text-[10px] font-semibold sm:inline-block ${
                        active ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-ink-600'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-ink-600 xl:inline-flex">
          <span className="h-2 w-2 rounded-full bg-brand-600" aria-hidden="true" />
          <span>{totalCount > 0 ? `${totalCount} indexed` : 'Loading…'}</span>
        </div>
      </div>
    </header>
  );
};
