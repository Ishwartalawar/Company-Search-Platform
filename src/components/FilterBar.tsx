import React from 'react';
import { Filter, LayoutGrid, List, RotateCcw, Download } from 'lucide-react';
import type { SortOption } from '../types/company';

interface FilterBarProps {
  states: string[];
  statuses: string[];
  stateCounts: Record<string, number>;
  statusCounts: Record<string, number>;
  selectedState: string;
  selectedStatus: string;
  renamedOnly: boolean;
  twinsOnly: boolean;
  sort: SortOption;
  viewMode: 'cards' | 'table';
  hasActiveFilters: boolean;
  resultCount: number;
  hasQuery: boolean;
  elapsedMs: number;
  onStateChange: (state: string) => void;
  onStatusChange: (status: string) => void;
  onRenamedOnlyChange: (val: boolean) => void;
  onTwinsOnlyChange: (val: boolean) => void;
  onSortChange: (sort: SortOption) => void;
  onViewModeChange: (mode: 'cards' | 'table') => void;
  onClearFilters: () => void;
  onExportCsv: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  states,
  statuses,
  stateCounts,
  statusCounts,
  selectedState,
  selectedStatus,
  renamedOnly,
  twinsOnly,
  sort,
  viewMode,
  hasActiveFilters,
  resultCount,
  hasQuery,
  elapsedMs,
  onStateChange,
  onStatusChange,
  onRenamedOnlyChange,
  onTwinsOnlyChange,
  onSortChange,
  onViewModeChange,
  onClearFilters,
  onExportCsv,
}) => {
  const totalStates = Object.values(stateCounts).reduce((a, b) => a + b, 0);
  const totalStatuses = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-400">
            <Filter className="h-3.5 w-3.5" />
            Filters
          </span>

          {/* State Dropdown */}
          <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/15">
            <span className="text-xs font-semibold text-ink-400">State</span>
            <select
              aria-label="Filter by state"
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value)}
              className="bg-transparent text-sm font-medium text-ink-900 focus:outline-none"
            >
              <option value="ALL">All States ({totalStates})</option>
              {states.map((st) => (
                <option key={st} value={st}>
                  {st} ({stateCounts[st] ?? 0})
                </option>
              ))}
            </select>
          </label>

          {/* Status Dropdown */}
          <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/15">
            <span className="text-xs font-semibold text-ink-400">Status</span>
            <select
              aria-label="Filter by company status"
              value={selectedStatus}
              onChange={(e) => onStatusChange(e.target.value)}
              className="bg-transparent text-sm font-medium text-ink-900 focus:outline-none"
            >
              <option value="ALL">All Statuses ({totalStatuses})</option>
              {statuses.map((st) => (
                <option key={st} value={st}>
                  {st} ({statusCounts[st] ?? 0})
                </option>
              ))}
            </select>
          </label>

          {/* Helpful quick toggles */}
          <button
            type="button"
            onClick={() => onRenamedOnlyChange(!renamedOnly)}
            aria-pressed={renamedOnly}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              renamedOnly
                ? 'border-brand-300 bg-brand-50 text-brand-700'
                : 'border-slate-200 bg-white text-ink-600 hover:bg-slate-50'
            }`}
          >
            Has old name
          </button>

          <button
            type="button"
            onClick={() => onTwinsOnlyChange(!twinsOnly)}
            aria-pressed={twinsOnly}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              twinsOnly
                ? 'border-brand-300 bg-brand-50 text-brand-700'
                : 'border-slate-200 bg-white text-ink-600 hover:bg-slate-50'
            }`}
          >
            Exact duplicate names
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear Filters
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm">
            <span className="text-xs font-semibold text-ink-400">Sort</span>
            <select
              aria-label="Sort results"
              value={sort}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="bg-transparent text-sm font-medium text-ink-900 focus:outline-none"
            >
              <option value="relevance">Best match</option>
              <option value="name-asc">Name (A–Z)</option>
              <option value="name-desc">Name (Z–A)</option>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="capital-desc">Highest capital</option>
              <option value="capital-asc">Lowest capital</option>
            </select>
          </label>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="View mode">
            <button
              type="button"
              onClick={() => onViewModeChange('cards')}
              aria-pressed={viewMode === 'cards'}
              title="Cards view"
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === 'cards' ? 'bg-white text-brand-700 shadow-2xs' : 'text-ink-400 hover:text-ink-900'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              aria-pressed={viewMode === 'table'}
              title="Table view"
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === 'table' ? 'bg-white text-brand-700 shadow-2xs' : 'text-ink-400 hover:text-ink-900'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={resultCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink-600 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-ink-600" aria-live="polite">
        <div>
          <span className="font-semibold text-ink-900">{resultCount}</span>{' '}
          {resultCount === 1 ? 'company' : 'companies'} found
          {hasQuery && <span className="text-ink-400"> · {elapsedMs.toFixed(1)} ms</span>}
        </div>
        {(selectedState !== 'ALL' || selectedStatus !== 'ALL' || renamedOnly || twinsOnly) && (
          <div className="text-[11px] text-ink-400">
            Showing filtered view — original 600-company dataset is unchanged
          </div>
        )}
      </div>
    </div>
  );
};
