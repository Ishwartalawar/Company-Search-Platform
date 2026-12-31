import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { Company, TwinGroup } from '../types/company';
import { formatCapitalCompact, formatDate } from '../utils/cin';
import { StatusBadge } from './StatusBadge';

interface SimilarNamesViewProps {
  groups: TwinGroup[];
  onCompareGroup: (cins: string[]) => void;
  onOpenCompany: (company: Company) => void;
}

export const SimilarNamesView: React.FC<SimilarNamesViewProps> = ({
  groups,
  onCompareGroup,
  onOpenCompany,
}) => {
  const [filterText, setFilterText] = useState('');

  const filteredGroups = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) => g.name.toLowerCase().includes(q) || g.states.some((s) => s.toLowerCase().includes(q))
    );
  }, [groups, filterText]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-ink-900">Exact Duplicate Company Names</h2>
          <p className="text-sm text-ink-600">
            {groups.length} groups where multiple distinct CINs share the exact same registered name.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter by name or state…"
            className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/15"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filteredGroups.slice(0, 60).map((g) => (
          <div key={g.name} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-ink-900">{g.name}</h3>
                <p className="text-xs text-ink-400">
                  {g.count} companies across {g.states.length} {g.states.length === 1 ? 'state' : 'states'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCompareGroup(g.companies.slice(0, 4).map((c) => c.company_number))}
                className="shrink-0 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
              >
                Compare
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {g.companies.map((c) => (
                <button
                  key={c.company_number}
                  type="button"
                  onClick={() => onOpenCompany(c)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs transition-colors hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-ink-900">
                      {c.state} · {formatDate(c.incorporated)} · {formatCapitalCompact(c.paid_up_capital_inr)}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-ink-400">
                      {c.company_number}
                      {c.old_name && <span className="font-sans text-brand-700"> · f/k/a {c.old_name}</span>}
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
