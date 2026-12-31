import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Clock,
  Hash,
  History,
  MapPin,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { Company, RecentSearchEntry, SearchType } from '../types/company';
import { formatSearchTypeLabel } from '../services/recentSearches';
import type { ActivePage } from './Header';

interface HomePageProps {
  companies: Company[];
  states: string[];
  statuses: string[];
  recentSearches: RecentSearchEntry[];
  onStartSearch: (params: { query?: string; searchType?: SearchType; state?: string; status?: string }) => void;
  onRepeatRecent: (entry: RecentSearchEntry) => void;
  onNavigate: (page: ActivePage) => void;
}

const POPULAR_EXAMPLES: Array<{ label: string; query: string; searchType: SearchType; tag: string }> = [
  { label: 'Chandika Textiles', query: 'Chandika Textiles', searchType: 'name', tag: 'Exact Name' },
  { label: 'chandka textles', query: 'chandka textles', searchType: 'name', tag: 'Typo Recovery' },
  { label: 'Everline Foods Pvt Ltd', query: 'Everline Foods Pvt Ltd', searchType: 'old_name', tag: 'Previous Name' },
  { label: 'U63241UP2023PTC100000', query: 'U63241UP2023PTC100000', searchType: 'cin', tag: 'Exact CIN' },
  { label: 'Manthan Logistics', query: 'Manthan Logistics', searchType: 'all', tag: 'Duplicate Names' },
];

export const HomePage: React.FC<HomePageProps> = ({
  companies,
  states,
  statuses,
  recentSearches,
  onStartSearch,
  onRepeatRecent,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState<SearchType>('all');

  const stats = useMemo(() => {
    const byStatus: Record<string, number> = {};
    let renamed = 0;
    for (const c of companies) {
      byStatus[c.status] = (byStatus[c.status] ?? 0) + 1;
      if (c.old_name) renamed += 1;
    }
    return {
      total: companies.length,
      stateCount: states.length,
      renamed,
      statusEntries: Object.entries(byStatus).sort((a, b) => b[1] - a[1]),
    };
  }, [companies, states]);

  const statusColorMap: Record<string, string> = {
    Active: 'bg-emerald-500',
    Amalgamated: 'bg-blue-500',
    'Strike Off': 'bg-red-500',
    'Under Liquidation': 'bg-amber-500',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartSearch({ query, searchType });
  };

  return (
    <div className="space-y-8">
      {/* Main Hero Search Panel */}
      <section className="rounded-2xl border border-slate-200 bg-white px-6 py-10 shadow-xs sm:px-10 sm:py-12">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            <Building2 className="h-3.5 w-3.5" />
            FileSure Business Intelligence Platform
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
            Find the Right Indian Company.
          </h1>
          <p className="mt-3 text-sm text-ink-600 sm:text-base">
            Search across <strong className="text-ink-900">{stats.total}</strong> official sample records by
            registered name, previous name, or exact registration number (CIN) — even with spelling mistakes.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-3" role="search">
            <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label="Search type">
              {(
                [
                  ['all', 'Smart All'],
                  ['name', 'Company Name'],
                  ['old_name', 'Previous Name'],
                  ['cin', 'Registration No. (Exact)'],
                ] as Array<[SearchType, string]>
              ).map(([type, label]) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSearchType(type)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    searchType === type
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-ink-600 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    searchType === 'cin'
                      ? 'Enter exact CIN (e.g. U63241UP2023PTC100000)'
                      : searchType === 'old_name'
                        ? 'Enter previous company name (e.g. Everline Foods)'
                        : 'Search company name, old name, or exact CIN…'
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white py-3.5 pr-4 pl-12 text-base text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
                />
              </div>
              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-700"
              >
                Search
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>

          {/* Popular examples */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-medium text-ink-400">Popular searches:</span>
            {POPULAR_EXAMPLES.map((ex) => (
              <button
                key={ex.query}
                type="button"
                onClick={() => onStartSearch({ query: ex.query, searchType: ex.searchType })}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-ink-600 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
              >
                <span>{ex.label}</span>
                <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">
                  {ex.tag}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Live Dataset Statistics (100% derived from CSV) */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-ink-400">Total Companies Indexed</div>
          <div className="mt-1.5 text-3xl font-bold text-ink-900">{stats.total}</div>
          <p className="mt-1 text-xs text-ink-600">
            Loaded directly from <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">public/data/companies.csv</code>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-ink-400">States Represented</div>
          <div className="mt-1.5 text-3xl font-bold text-ink-900">{stats.stateCount}</div>
          <p className="mt-1 text-xs text-ink-600">
            {stats.renamed} companies have a recorded previous name
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Status Distribution</div>
          <div className="space-y-1.5">
            {stats.statusEntries.map(([st, count]) => (
              <button
                key={st}
                type="button"
                onClick={() => onStartSearch({ status: st })}
                className="flex w-full items-center gap-2 text-xs hover:text-brand-700"
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ${statusColorMap[st] ?? 'bg-brand-600'}`} />
                <span className="w-28 truncate text-left font-medium text-ink-900">{st}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <span
                    className={`block h-full rounded-full ${statusColorMap[st] ?? 'bg-brand-600'}`}
                    style={{ width: `${stats.total ? (count / stats.total) * 100 : 0}%` }}
                  />
                </span>
                <span className="w-8 text-right font-semibold text-ink-600">{count}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Search Mode Entry Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onStartSearch({ searchType: 'name' })}
          className="flex flex-col items-start rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-brand-300 hover:shadow-md"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
            <Building2 className="h-5 w-5" />
          </span>
          <h2 className="mt-3 text-sm font-bold text-ink-900">By Company Name</h2>
          <p className="mt-1 text-xs text-ink-600">
            Exact, partial, reordered, and typo-tolerant matching powered by Fuse.js.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onStartSearch({ searchType: 'cin' })}
          className="flex flex-col items-start rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-brand-300 hover:shadow-md"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <Hash className="h-5 w-5" />
          </span>
          <h2 className="mt-3 text-sm font-bold text-ink-900">By Registration Number</h2>
          <p className="mt-1 text-xs text-ink-600">
            Strict exact CIN matching only — zero fuzzy or partial false positives.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onStartSearch({ searchType: 'old_name' })}
          className="flex flex-col items-start rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-brand-300 hover:shadow-md"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <History className="h-5 w-5" />
          </span>
          <h2 className="mt-3 text-sm font-bold text-ink-900">By Previous Name</h2>
          <p className="mt-1 text-xs text-ink-600">
            Trace renamed companies and see their current legal identity clearly.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assistant')}
          className="flex flex-col items-start rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-brand-300 hover:shadow-md"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50 text-purple-700">
            <Sparkles className="h-5 w-5" />
          </span>
          <h2 className="mt-3 text-sm font-bold text-ink-900">AI Search Assistant</h2>
          <p className="mt-1 text-xs text-ink-600">
            Ask in plain English using local query understanding — no API key needed.
          </p>
        </button>
      </section>

      {/* Recent Searches & Filter Shortcuts */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-sm font-bold text-ink-900">
              <Clock className="h-4 w-4 text-brand-700" />
              Recent Searches
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('recent')}
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              View all &rarr;
            </button>
          </div>
          {recentSearches.length === 0 ? (
            <p className="rounded-lg bg-slate-50 p-4 text-xs text-ink-400">
              Your recent searches will appear here and persist across page refreshes.
            </p>
          ) : (
            <div className="space-y-1.5">
              {recentSearches.slice(0, 5).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onRepeatRecent(entry)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-left text-xs transition-colors hover:border-brand-200 hover:bg-brand-50"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-ink-900">{entry.query}</span>
                    <span className="ml-2 text-ink-400">{formatSearchTypeLabel(entry.searchType)}</span>
                  </div>
                  <span className="shrink-0 font-medium text-ink-600">
                    {entry.resultCount} {entry.resultCount === 1 ? 'hit' : 'hits'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-sm font-bold text-ink-900">
              <MapPin className="h-4 w-4 text-brand-700" />
              Quick Filter Shortcuts
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('lookup')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
            >
              <Zap className="h-3.5 w-3.5" />
              Quick Lookup
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {statuses.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onStartSearch({ status: st })}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-ink-700 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
              >
                Status: {st}
              </button>
            ))}
            {states.slice(0, 6).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onStartSearch({ state: st })}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-ink-600 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
