import React, { useMemo } from 'react';
import type { Company } from '../types/company';
import { formatCapitalCompact } from '../utils/cin';

interface OverviewInsightsProps {
  companies: Company[];
  onFilterState: (state: string) => void;
  onFilterStatus: (status: string) => void;
}

export const OverviewInsights: React.FC<OverviewInsightsProps> = ({
  companies,
  onFilterState,
  onFilterStatus,
}) => {
  const stats = useMemo(() => {
    const byStatus: Record<string, number> = {};
    const byState: Record<string, number> = {};
    let renamed = 0;
    let totalCap = 0;
    let capCount = 0;

    for (const c of companies) {
      byStatus[c.status] = (byStatus[c.status] ?? 0) + 1;
      byState[c.state] = (byState[c.state] ?? 0) + 1;
      if (c.old_name) renamed += 1;
      if (c.paid_up_capital_inr !== null) {
        totalCap += c.paid_up_capital_inr;
        capCount += 1;
      }
    }

    const active = byStatus['Active'] ?? 0;
    return {
      total: companies.length,
      active,
      activePct: companies.length ? ((active / companies.length) * 100).toFixed(1) : '0',
      renamed,
      totalCap,
      avgCap: capCount ? Math.round(totalCap / capCount) : 0,
      statusEntries: Object.entries(byStatus).sort((a, b) => b[1] - a[1]),
      stateEntries: Object.entries(byState).sort((a, b) => b[1] - a[1]),
    };
  }, [companies]);

  const maxState = Math.max(1, ...stats.stateEntries.map(([, n]) => n));
  const statusColors: Record<string, string> = {
    Active: 'bg-emerald-500',
    Amalgamated: 'bg-blue-500',
    'Strike Off': 'bg-red-500',
    'Under Liquidation': 'bg-amber-500',
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold text-ink-900">Dataset Overview</h2>
        <p className="text-sm text-ink-600">
          Metrics computed directly from <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">public/data/companies.csv</code>. Click any bar to filter in Company Search.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">Total Companies</div>
          <div className="mt-1 text-2xl font-bold text-ink-900">{stats.total}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">Active Rate</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{stats.activePct}%</div>
          <div className="text-xs text-ink-400">{stats.active} active</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">Total Capital</div>
          <div className="mt-1 text-2xl font-bold text-ink-900">{formatCapitalCompact(stats.totalCap)}</div>
          <div className="text-xs text-ink-400">Avg {formatCapitalCompact(stats.avgCap)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">Renamed Entities</div>
          <div className="mt-1 text-2xl font-bold text-brand-700">{stats.renamed}</div>
          <div className="text-xs text-ink-400">With old_name recorded</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="mb-3 text-sm font-bold text-ink-900">By Company Status</h3>
          <div className="space-y-2.5">
            {stats.statusEntries.map(([status, count]) => (
              <button
                key={status}
                type="button"
                onClick={() => onFilterStatus(status)}
                className="grid w-full grid-cols-[130px_1fr_44px] items-center gap-3 rounded-md py-1 text-left text-xs hover:bg-slate-50"
              >
                <span className="font-medium text-ink-900">{status}</span>
                <span className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <span
                    className={`block h-full rounded-full ${statusColors[status] ?? 'bg-brand-600'}`}
                    style={{ width: `${(count / stats.total) * 100}%` }}
                  />
                </span>
                <span className="text-right font-semibold text-ink-600">{count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="mb-3 text-sm font-bold text-ink-900">By State</h3>
          <div className="space-y-2">
            {stats.stateEntries.map(([st, count]) => (
              <button
                key={st}
                type="button"
                onClick={() => onFilterState(st)}
                className="grid w-full grid-cols-[130px_1fr_44px] items-center gap-3 rounded-md py-1 text-left text-xs hover:bg-slate-50"
              >
                <span className="font-medium text-ink-900">{st}</span>
                <span className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <span
                    className="block h-full rounded-full bg-brand-600"
                    style={{ width: `${(count / maxState) * 100}%` }}
                  />
                </span>
                <span className="text-right font-semibold text-ink-600">{count}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
