import React from 'react';
import { Clock, RotateCcw, Trash2 } from 'lucide-react';
import type { RecentSearchEntry } from '../types/company';
import { formatSearchTypeLabel } from '../services/recentSearches';

interface RecentSearchesViewProps {
  entries: RecentSearchEntry[];
  onRepeat: (entry: RecentSearchEntry) => void;
  onDeleteOne: (id: string) => void;
  onClearAll: () => void;
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const RecentSearchesView: React.FC<RecentSearchesViewProps> = ({
  entries,
  onRepeat,
  onDeleteOne,
  onClearAll,
}) => {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Clock className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-bold text-ink-900">Recent Searches ({entries.length})</h1>
            <p className="text-xs text-ink-600">
              Saved locally in your browser. Includes successful and zero-result searches with filters.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={entries.length === 0}
          onClick={onClearAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Search History
        </button>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Clock className="mx-auto h-8 w-8 text-ink-400" />
          <h2 className="mt-3 text-base font-semibold text-ink-900">No search history yet</h2>
          <p className="mt-1 text-sm text-ink-600">
            Run a search in Company Search or Quick Lookup — it will automatically appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink-900 break-all">{entry.query}</span>
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                    {formatSearchTypeLabel(entry.searchType)}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      entry.resultCount > 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {entry.resultCount} {entry.resultCount === 1 ? 'result' : 'results'}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-2 text-xs text-ink-400">
                  <span>{formatTimestamp(entry.timestamp)}</span>
                  {entry.state !== 'ALL' && <span>· State: {entry.state}</span>}
                  {entry.status !== 'ALL' && <span>· Status: {entry.status}</span>}
                  {entry.renamedOnly && <span>· Renamed only</span>}
                  {entry.twinsOnly && <span>· Duplicates only</span>}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRepeat(entry)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Repeat
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteOne(entry.id)}
                  aria-label={`Delete search ${entry.query}`}
                  className="rounded-lg border border-slate-200 p-1.5 text-ink-400 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
