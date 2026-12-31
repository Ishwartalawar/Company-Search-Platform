import React from 'react';
import { Check, Copy, ArrowRight } from 'lucide-react';
import type { SearchResultItem } from '../types/company';
import { formatCapitalCompact, formatCapitalExact, formatDate, getCompanyMonogram, STATE_TO_CODE } from '../utils/cin';
import { HighlightText } from './HighlightText';
import { StatusBadge } from './StatusBadge';

interface CompanyTableProps {
  items: SearchResultItem[];
  selectedCins: Set<string>;
  copiedCin: string | null;
  onCopyCin: (cin: string) => void;
  onToggleCompare: (cin: string) => void;
  onOpenDetail: (item: SearchResultItem) => void;
}

export const CompanyTable: React.FC<CompanyTableProps> = ({
  items,
  selectedCins,
  copiedCin,
  onCopyCin,
  onToggleCompare,
  onOpenDetail,
}) => {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <th className="w-10 px-3 py-3 text-center">Cmp</th>
              <th className="px-3 py-3">Company</th>
              <th className="px-3 py-3">CIN</th>
              <th className="px-3 py-3">Former Name</th>
              <th className="px-3 py-3">State</th>
              <th className="px-3 py-3">Incorporated</th>
              <th className="px-3 py-3 text-right">Capital</th>
              <th className="px-3 py-3">Status</th>
              <th className="w-16 px-3 py-3 text-right">View</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => {
              const { company, matchedField, highlightTerms, matchLabel, exactTwinCount } = item;
              const mono = getCompanyMonogram(company.name);
              const selected = selectedCins.has(company.company_number);
              const copied = copiedCin === company.company_number;

              return (
                <tr
                  key={company.company_number}
                  className={`transition-colors ${selected ? 'bg-brand-50/50' : 'hover:bg-slate-50/80'}`}
                >
                  <td className="px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => onToggleCompare(company.company_number)}
                      aria-label={`Select ${company.name} to compare`}
                      className="h-4 w-4 rounded border-slate-300 accent-brand-600"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[11px] font-bold"
                        style={{ backgroundColor: mono.bg, color: mono.fg }}
                        aria-hidden="true"
                      >
                        {mono.initials}
                      </span>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenDetail(item)}
                          className="text-left font-semibold text-ink-900 hover:text-brand-700 hover:underline"
                        >
                          {matchedField === 'name' || matchedField === 'both' ? (
                            <HighlightText text={company.name} terms={highlightTerms} />
                          ) : (
                            company.name
                          )}
                        </button>
                        {(matchLabel || exactTwinCount > 1) && (
                          <div className="mt-0.5 flex flex-wrap gap-1">
                            {matchLabel && (
                              <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">
                                {matchLabel}
                              </span>
                            )}
                            {exactTwinCount > 1 && (
                              <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-ink-600">
                                Twin &times;{exactTwinCount}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-xs text-ink-900">
                        {matchedField === 'company_number' ? (
                          <HighlightText text={company.company_number} terms={highlightTerms} />
                        ) : (
                          company.company_number
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCopyCin(company.company_number)}
                        aria-label={`Copy CIN ${company.company_number}`}
                        className="rounded p-1 text-ink-400 hover:bg-slate-100 hover:text-ink-900"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-xs text-ink-600">
                    {company.old_name ? (
                      matchedField === 'old_name' || matchedField === 'both' ? (
                        <HighlightText text={company.old_name} terms={highlightTerms} className="font-medium text-brand-800" />
                      ) : (
                        company.old_name
                      )
                    ) : (
                      <span className="text-ink-400">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-ink-900">
                    <span className="mr-1 rounded bg-slate-100 px-1 py-0.5 font-mono text-[10px] text-ink-400">
                      {STATE_TO_CODE[company.state] ?? ''}
                    </span>
                    {company.state}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-ink-600">{formatDate(company.incorporated)}</td>
                  <td className="px-3 py-3 text-right font-medium whitespace-nowrap text-ink-900" title={formatCapitalExact(company.paid_up_capital_inr)}>
                    {formatCapitalCompact(company.paid_up_capital_inr)}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <StatusBadge status={company.status} />
                  </td>
                  <td className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(item)}
                      aria-label={`Open details for ${company.name}`}
                      className="inline-flex items-center rounded-md p-1.5 text-brand-700 hover:bg-brand-50"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
