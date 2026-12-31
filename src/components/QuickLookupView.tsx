import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Hash, Search, Zap } from 'lucide-react';
import { quickLookupCompany, type CompanySearchIndex } from '../services/searchEngine';
import type { Company } from '../types/company';
import { formatCapitalCompact, formatDate } from '../utils/cin';
import { StatusBadge } from './StatusBadge';

interface QuickLookupViewProps {
  index: CompanySearchIndex;
  onOpenCompany: (company: Company) => void;
  onRecordLookup: (query: string, mode: 'cin' | 'name', resultCount: number) => void;
}

export const QuickLookupView: React.FC<QuickLookupViewProps> = ({
  index,
  onOpenCompany,
  onRecordLookup,
}) => {
  const [mode, setMode] = useState<'cin' | 'name'>('cin');
  const [input, setInput] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');

  const outcome = useMemo(() => {
    if (!submittedQuery.trim()) return null;
    return quickLookupCompany(index, submittedQuery, mode);
  }, [index, submittedQuery, mode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    setSubmittedQuery(q);
    if (q) {
      const res = quickLookupCompany(index, q, mode);
      onRecordLookup(q, mode, res.matches.length);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Zap className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-ink-900">Quick Lookup</h1>
            <p className="text-xs text-ink-600">
              Fast exact company identification by registration number (CIN) or exact company name.
            </p>
          </div>
        </div>

        <div className="mt-5 inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1" role="group" aria-label="Quick lookup mode">
          <button
            type="button"
            onClick={() => {
              setMode('cin');
              setSubmittedQuery('');
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'cin' ? 'bg-white text-brand-700 shadow-2xs' : 'text-ink-600 hover:text-ink-900'
            }`}
          >
            <Hash className="h-3.5 w-3.5" />
            Registration Number (Strict Exact)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('name');
              setSubmittedQuery('');
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'name' ? 'bg-white text-brand-700 shadow-2xs' : 'text-ink-600 hover:text-ink-900'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            Exact Company Name
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              mode === 'cin'
                ? 'Enter full exact CIN, e.g. U63241UP2023PTC100000'
                : 'Enter exact company name, e.g. Bluepeak Infra India Limited'
            }
            className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-mono sm:text-base focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
            spellCheck={false}
          />
          <button
            type="submit"
            className="rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Look up
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span className="text-ink-400">Try:</span>
          {mode === 'cin' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  const v = 'U63241UP2023PTC100000';
                  setInput(v);
                  setSubmittedQuery(v);
                  onRecordLookup(v, 'cin', quickLookupCompany(index, v, 'cin').matches.length);
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] hover:border-brand-200 hover:bg-brand-50"
              >
                U63241UP2023PTC100000
              </button>
              <button
                type="button"
                onClick={() => {
                  const v = 'U63241UP2023PTC100001';
                  setInput(v);
                  setSubmittedQuery(v);
                  onRecordLookup(v, 'cin', quickLookupCompany(index, v, 'cin').matches.length);
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] hover:border-red-200 hover:bg-red-50"
              >
                U63241UP2023PTC100001 (No match test)
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                const v = 'Bluepeak Infra India Limited';
                setInput(v);
                setSubmittedQuery(v);
                onRecordLookup(v, 'name', quickLookupCompany(index, v, 'name').matches.length);
              }}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] hover:border-brand-200 hover:bg-brand-50"
            >
              Bluepeak Infra India Limited
            </button>
          )}
        </div>
      </div>

      {/* Results Area */}
      {outcome && outcome.exactCinNotFound && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-red-600" />
          <h2 className="mt-2.5 text-base font-bold text-red-900">
            No company found with this exact registration number.
          </h2>
          <p className="mt-1 text-sm text-red-800">
            Entered: <code className="rounded bg-white px-2 py-0.5 font-mono text-xs">{submittedQuery}</code>
          </p>
          <p className="mt-2 text-xs text-red-700">
            Please double-check every character and digit. Quick Lookup never uses fuzzy or partial matching for registration numbers.
          </p>

          {outcome.closeCinMatches.length > 0 && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-white p-4 text-left">
              <div className="mb-2 text-xs font-bold uppercase tracking-wide text-amber-800">
                Did you mean one of these close company numbers? (Verify digits)
              </div>
              <div className="space-y-2">
                {outcome.closeCinMatches.map((item) => (
                  <button
                    key={item.company.company_number}
                    type="button"
                    onClick={() => onOpenCompany(item.company)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left transition-colors hover:border-brand-300 hover:bg-brand-50"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-ink-900">{item.company.name}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-600">
                        <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-900">
                          {item.company.company_number}
                        </code>
                        <span>{item.company.state}</span>
                        <span className="font-medium text-amber-700">{item.matchLabel}</span>
                      </div>
                    </div>
                    <StatusBadge status={item.company.status} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {outcome && !outcome.exactCinNotFound && outcome.matches.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
          <h2 className="text-sm font-bold text-ink-900">No exact match found for “{submittedQuery}”</h2>
          <p className="mt-1 text-xs text-ink-600">Try checking the spelling or switching to Company Search.</p>
        </div>
      )}

      {outcome && outcome.matches.length > 0 && (
        <div className="space-y-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            {outcome.matches.length} {outcome.matches.length === 1 ? 'record found' : 'records found'}
          </div>
          {outcome.matches.map((it) => (
            <button
              key={it.company.company_number}
              type="button"
              onClick={() => onOpenCompany(it.company)}
              className="flex w-full flex-col gap-2 rounded-xl border border-slate-200 bg-white p-5 text-left shadow-2xs transition-all hover:border-brand-300 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="text-base font-bold text-ink-900">{it.company.name}</div>
                {it.company.old_name && (
                  <div className="mt-0.5 text-xs text-brand-700">
                    Previously registered as: <strong>{it.company.old_name}</strong>
                  </div>
                )}
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-ink-600">
                  <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-ink-900">
                    {it.company.company_number}
                  </code>
                  <span>{it.company.state}</span>
                  <span>{formatDate(it.company.incorporated)}</span>
                  <span>{formatCapitalCompact(it.company.paid_up_capital_inr)}</span>
                </div>
              </div>
              <StatusBadge status={it.company.status} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
