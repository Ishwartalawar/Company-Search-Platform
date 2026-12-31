import React from 'react';
import { ArrowRight, Check, Copy, History, Layers } from 'lucide-react';
import type { SearchResultItem } from '../types/company';
import {
  formatCapitalCompact,
  formatCapitalExact,
  formatDate,
  getCompanyAgeYears,
  getCompanyMonogram,
} from '../utils/cin';
import { HighlightText } from './HighlightText';
import { StatusBadge } from './StatusBadge';

interface CompanyCardProps {
  item: SearchResultItem;
  isSelectedForCompare: boolean;
  copiedCin: string | null;
  onCopyCin: (cin: string) => void;
  onToggleCompare: (cin: string) => void;
  onOpenDetail: (item: SearchResultItem) => void;
}

function getMatchBadgeClass(item: SearchResultItem): string {
  if (item.matchedField === 'company_number') {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  if (item.matchedField === 'old_name') {
    return 'bg-brand-50 text-brand-700 border-brand-200';
  }
  return 'bg-slate-100 text-ink-600 border-slate-200';
}

export const CompanyCard: React.FC<CompanyCardProps> = ({
  item,
  isSelectedForCompare,
  copiedCin,
  onCopyCin,
  onToggleCompare,
  onOpenDetail,
}) => {
  const { company, decodedCin, matchLabel, matchedField, highlightTerms, exactTwinCount } = item;
  const monogram = getCompanyMonogram(company.name);
  const ageYears = getCompanyAgeYears(company.incorporated);
  const isCopied = copiedCin === company.company_number;

  return (
    <article
      className={`group flex flex-col justify-between rounded-xl border bg-white p-4 shadow-2xs transition-all hover:shadow-md ${
        isSelectedForCompare ? 'border-brand-500 ring-2 ring-brand-500/15' : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-black/5 text-xs font-bold tracking-wide"
              style={{ backgroundColor: monogram.bg, color: monogram.fg }}
              aria-hidden="true"
            >
              {monogram.initials}
            </span>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => onOpenDetail(item)}
                className="text-left text-base font-semibold leading-snug text-ink-900 transition-colors hover:text-brand-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                {matchedField === 'name' || matchedField === 'both' ? (
                  <HighlightText text={company.name} terms={highlightTerms} />
                ) : (
                  company.name
                )}
              </button>

              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {matchLabel && (
                  <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getMatchBadgeClass(item)}`}>
                    {matchLabel}
                  </span>
                )}
                {exactTwinCount > 1 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-ink-600">
                    <Layers className="h-3 w-3" />
                    {exactTwinCount} share exact name
                  </span>
                )}
              </div>
            </div>
          </div>

          <StatusBadge status={company.status} />
        </div>

        {company.old_name && (
          <div
            className={`mt-3 flex items-start gap-1.5 rounded-lg px-2.5 py-1.5 text-xs ${
              matchedField === 'old_name' || matchedField === 'both'
                ? 'border border-brand-200 bg-brand-50 text-brand-800'
                : 'bg-slate-50 text-ink-600'
            }`}
          >
            <History className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">
              <strong className="font-semibold">Formerly:</strong>{' '}
              {matchedField === 'old_name' || matchedField === 'both' ? (
                <HighlightText text={company.old_name} terms={highlightTerms} />
              ) : (
                company.old_name
              )}
            </span>
          </div>
        )}

        <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-slate-100 pt-3 text-sm sm:grid-cols-4">
          <div className="col-span-2">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
              Company Registration No. (CIN)
            </dt>
            <dd className="mt-0.5 flex items-center gap-1.5">
              <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-medium text-ink-900">
                {matchedField === 'company_number' ? (
                  <HighlightText text={company.company_number} terms={highlightTerms} />
                ) : (
                  company.company_number
                )}
              </span>
              <button
                type="button"
                onClick={() => onCopyCin(company.company_number)}
                title="Copy CIN"
                aria-label={`Copy CIN ${company.company_number}`}
                className={`rounded-md p-1 transition-colors ${
                  isCopied ? 'bg-emerald-50 text-emerald-700' : 'text-ink-400 hover:bg-slate-100 hover:text-ink-900'
                }`}
              >
                {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">State</dt>
            <dd className="mt-0.5 font-medium text-ink-900">{company.state}</dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Paid-up Capital</dt>
            <dd className="mt-0.5 font-medium text-ink-900" title={formatCapitalExact(company.paid_up_capital_inr)}>
              {formatCapitalCompact(company.paid_up_capital_inr)}
            </dd>
          </div>

          <div className="col-span-2 sm:col-span-2">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Incorporated</dt>
            <dd className="mt-0.5 font-medium text-ink-900">
              {formatDate(company.incorporated)}
              {ageYears !== null && <span className="ml-1.5 text-xs font-normal text-ink-400">({ageYears} yrs)</span>}
            </dd>
          </div>

          <div className="col-span-2 sm:col-span-2">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Entity Type</dt>
            <dd className="mt-0.5 font-medium text-ink-900">
              {decodedCin ? `${decodedCin.shortType} (${decodedCin.companyTypeCode})` : 'Unavailable'}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-600 select-none">
          <input
            type="checkbox"
            checked={isSelectedForCompare}
            onChange={() => onToggleCompare(company.company_number)}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 accent-brand-600 focus:ring-brand-500"
          />
          <span>Compare</span>
        </label>
        <button
          type="button"
          onClick={() => onOpenDetail(item)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 transition-colors hover:text-brand-800 hover:underline"
        >
          View details
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
};
