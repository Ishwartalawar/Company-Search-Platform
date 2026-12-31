import React, { useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import type { SearchType } from '../types/company';

interface SearchHeroProps {
  query: string;
  searchType: SearchType;
  onQueryChange: (value: string) => void;
  onSearchTypeChange: (type: SearchType) => void;
  onClearQuery: () => void;
  examples: Array<{ label: string; tag: string; query: string; searchType: SearchType }>;
  totalCount: number;
  disabled?: boolean;
}

const SEARCH_TYPES: Array<{ id: SearchType; label: string; hint: string }> = [
  { id: 'all', label: 'Smart All', hint: 'Name, previous name, or exact CIN' },
  { id: 'name', label: 'Company Name', hint: 'Current registered name (fuzzy)' },
  { id: 'old_name', label: 'Previous Name', hint: 'Formerly registered name' },
  { id: 'cin', label: 'Registration No. (Exact)', hint: 'Strict exact match only' },
];

export const SearchHero: React.FC<SearchHeroProps> = ({
  query,
  searchType,
  onQueryChange,
  onSearchTypeChange,
  onClearQuery,
  examples,
  totalCount,
  disabled = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.tagName === 'SELECT';
      if (e.key === '/' && !inField) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === inputRef.current && query) {
        onClearQuery();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [query, onClearQuery]);

  const placeholder =
    searchType === 'cin'
      ? 'Enter EXACT registration number (e.g. U63241UP2023PTC100000)'
      : searchType === 'old_name'
        ? 'Search by previous registered name (e.g. Everline Foods)'
        : searchType === 'name'
          ? 'Search by current company name (typos supported)'
          : 'Search by company name, previous name, or exact CIN…';

  return (
    <section className="border-b border-slate-200/80 bg-gradient-to-b from-white to-[#F7F6FB]">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
            Advanced Company Search
          </h1>
          <p className="mt-2 text-sm text-ink-600">
            Intelligent name &amp; former-name search across <strong className="text-ink-900">{totalCount || 600}</strong> companies, plus{' '}
            <strong className="text-ink-900">strict exact</strong> registration number matching.
          </p>

          {/* Search Type Selector */}
          <div className="mt-5 flex flex-wrap justify-center gap-1.5" role="group" aria-label="Search type">
            {SEARCH_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                title={t.hint}
                aria-pressed={searchType === t.id}
                onClick={() => onSearchTypeChange(t.id)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  searchType === t.id
                    ? 'border-brand-600 bg-brand-600 text-white shadow-2xs'
                    : 'border-slate-200 bg-white text-ink-600 hover:bg-slate-50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-3.5">
            <label htmlFor="company-search-input" className="sr-only">
              {placeholder}
            </label>
            <div className="relative flex items-center rounded-xl border border-slate-300 bg-white shadow-sm transition-all focus-within:border-brand-600 focus-within:ring-4 focus-within:ring-brand-500/15 focus-within:shadow-md">
              <Search className="pointer-events-none absolute left-4 h-5 w-5 text-ink-400" aria-hidden="true" />
              <input
                ref={inputRef}
                id="company-search-input"
                type="search"
                value={query}
                disabled={disabled}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder={placeholder}
                autoComplete="off"
                spellCheck={false}
                className={`w-full rounded-xl bg-transparent py-3.5 pr-20 pl-12 text-base text-ink-900 placeholder:text-ink-400 focus:outline-none disabled:opacity-60 ${
                  searchType === 'cin' ? 'font-mono' : ''
                }`}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    onClearQuery();
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="absolute right-11 flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-ink-600 hover:bg-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <kbd className="pointer-events-none absolute right-3.5 hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-ink-400 sm:inline-block">
                /
              </kbd>
            </div>
          </form>

          {searchType === 'cin' && (
            <p className="mt-2 text-xs text-emerald-700">
              Strict exact mode active: only an identical registration number matches (no fuzzy or partial matching).
            </p>
          )}

          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-medium text-ink-400">Try:</span>
            {examples.map((ex) => (
              <button
                key={ex.query}
                type="button"
                onClick={() => {
                  onSearchTypeChange(ex.searchType);
                  onQueryChange(ex.query);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-ink-600 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
              >
                <span>{ex.label}</span>
                <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700">
                  {ex.tag}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
