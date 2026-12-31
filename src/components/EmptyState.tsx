import React from 'react';
import { AlertCircle, Hash, SearchX, RotateCcw } from 'lucide-react';
import type { SearchExecutionResult } from '../types/company';
import { StatusBadge } from './StatusBadge';

interface EmptyStateProps {
  result: SearchExecutionResult;
  hasActiveFilters: boolean;
  onApplyQuery: (query: string) => void;
  onClearFilters: () => void;
  onResetAll: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  result,
  hasActiveFilters,
  onApplyQuery,
  onClearFilters,
  onResetAll,
}) => {
  // STRICT exact registration number not found state (never suggests fuzzy name fallback!)
  if (result.exactCinNotFound) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-10 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-red-600 shadow-2xs">
          <Hash className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-red-900">
          No company found with this exact registration number.
        </h2>
        <p className="mt-2 text-sm text-red-800">
          Entered: <code className="rounded bg-white px-2 py-0.5 font-mono text-xs">{result.effectiveQuery}</code>
        </p>
        <p className="mt-2 text-xs text-red-700">
          Registration number search uses <strong>strict exact matching only</strong>. Partial, fuzzy, and company-name fallbacks are disabled to prevent false matches. Please check every character and digit of the entered number.
        </p>

        {result.closeCinMatches.length > 0 && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-white p-4 text-left">
            <div className="mb-2 text-xs font-bold uppercase tracking-wide text-amber-800">
              Did you mean one of these close company numbers? (Verify digits)
            </div>
            <div className="space-y-2">
              {result.closeCinMatches.map((item) => (
                <button
                  key={item.company.company_number}
                  type="button"
                  onClick={() => onApplyQuery(item.company.company_number)}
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

        <button
          type="button"
          onClick={onResetAll}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
        >
          <RotateCcw className="h-4 w-4" />
          Start a new search
        </button>
      </div>
    );
  }

  if (result.noSearchableTerms) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold text-ink-900">Enter a company name, old name, or CIN</h2>
        <p className="mt-1.5 text-sm text-ink-600">
          Your search contained only punctuation or symbols, which couldn’t be matched against company records.
        </p>
        <button
          type="button"
          onClick={onResetAll}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <RotateCcw className="h-4 w-4" />
          Browse all companies
        </button>
      </div>
    );
  }

  // Filters are hiding valid matches
  if (hasActiveFilters && result.unfilteredMatches > 0) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-brand-200 bg-white p-10 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <SearchX className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold text-ink-900">No results match your current filters</h2>
        <p className="mt-1.5 text-sm text-ink-600">
          <strong className="text-ink-900">{result.unfilteredMatches}</strong>{' '}
          {result.unfilteredMatches === 1 ? 'company matches' : 'companies match'}{' '}
          {result.hasQuery ? `“${result.effectiveQuery}”` : 'in the dataset'} if you remove the active filters.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Remove filters &amp; show {result.unfilteredMatches}
          </button>
          <button
            type="button"
            onClick={onResetAll}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-ink-900 hover:bg-slate-50"
          >
            Reset search
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <SearchX className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-semibold text-ink-900 break-words">
        No companies found for “{result.effectiveQuery}”
      </h2>
      <p className="mt-1.5 text-sm text-ink-600">
        Check the spelling, try a shorter company name, or enter an exact CIN registration number.
      </p>

      {result.suggestions.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs font-medium text-ink-400">Did you mean:</span>
          {result.suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onApplyQuery(s)}
              className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <ul className="mx-auto mt-5 max-w-md list-disc space-y-1.5 rounded-xl bg-slate-50 p-4 pl-8 text-left text-xs text-ink-600">
        <li>Check the spelling of unusual words.</li>
        <li>Try a shorter company name (e.g. <strong>Bluepeak</strong> or <strong>Manthan</strong>).</li>
        <li>Search using a previous name (e.g. <strong>Everline Foods</strong>).</li>
        <li>Search using an exact registration number (e.g. <strong>U63241UP2023PTC100000</strong>).</li>
        {hasActiveFilters && <li>Remove active State or Status filters to broaden results.</li>}
      </ul>

      <button
        type="button"
        onClick={onResetAll}
        className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-ink-900 hover:bg-slate-50"
      >
        <RotateCcw className="h-4 w-4" />
        Reset search &amp; filters
      </button>
    </div>
  );
};
