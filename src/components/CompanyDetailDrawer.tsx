import React, { useEffect } from 'react';
import { ArrowLeft, Check, Copy, History, RotateCcw, X } from 'lucide-react';
import type { Company } from '../types/company';
import {
  decodeCin,
  extractSector,
  formatCapitalCompact,
  formatCapitalExact,
  formatDate,
  getCompanyAgeYears,
} from '../utils/cin';
import { StatusBadge } from './StatusBadge';

interface CompanyDetailDrawerProps {
  company: Company | null;
  twins: { exact: Company[]; related: Company[] };
  isSelectedForCompare: boolean;
  copiedCin: string | null;
  onClose: () => void;
  onStartNewSearch: () => void;
  onCopyCin: (cin: string) => void;
  onToggleCompare: (cin: string) => void;
  onOpenCompany: (company: Company) => void;
  onCompareGroup: (cins: string[]) => void;
}

export const CompanyDetailDrawer: React.FC<CompanyDetailDrawerProps> = ({
  company,
  twins,
  isSelectedForCompare,
  copiedCin,
  onClose,
  onStartNewSearch,
  onCopyCin,
  onToggleCompare,
  onOpenCompany,
  onCompareGroup,
}) => {
  useEffect(() => {
    if (!company) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [company, onClose]);

  if (!company) return null;

  const cinInfo = decodeCin(company.company_number);
  const sector = extractSector(company.name);
  const ageYears = getCompanyAgeYears(company.incorporated);
  const twinItems = [...twins.exact, ...twins.related.slice(0, 5)];
  const copied = copiedCin === company.company_number;

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-ink-900/45 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-drawer-title"
        className="animate-slide-in flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
      >
        {/* Top bar with Back to Search */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="mb-1.5 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to search
            </button>
            <h2 id="detail-drawer-title" className="text-lg font-bold text-ink-900 break-words">
              {company.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close company details"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 text-ink-600 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Status & Registration identity */}
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={company.status} />
            <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-medium text-ink-900">
              {company.company_number}
              <button
                type="button"
                onClick={() => onCopyCin(company.company_number)}
                className="ml-0.5 text-ink-400 hover:text-ink-900"
                aria-label="Copy registration number"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </span>
            <button
              type="button"
              onClick={() => onToggleCompare(company.company_number)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                isSelectedForCompare
                  ? 'border-brand-300 bg-brand-50 text-brand-700'
                  : 'border-slate-200 bg-white text-ink-600 hover:bg-slate-50'
              }`}
            >
              {isSelectedForCompare ? 'Selected to compare' : '+ Compare'}
            </button>
          </div>

          {/* Previous company name */}
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-400">
              Previous Company Name
            </h3>
            {company.old_name ? (
              <div className="flex items-start gap-2 rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm text-brand-800">
                <History className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{company.old_name}</span>
              </div>
            ) : (
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-ink-400">
                No previous company name recorded in the CSV dataset.
              </p>
            )}
          </section>

          {/* Identity, Location, Status & Dataset Fields */}
          <section>
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-ink-400">
              Company Information
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] font-semibold uppercase text-ink-400">Location (State)</div>
                <div className="mt-0.5 text-sm font-semibold text-ink-900">{company.state}</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] font-semibold uppercase text-ink-400">Status</div>
                <div className="mt-1"><StatusBadge status={company.status} /></div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] font-semibold uppercase text-ink-400">Incorporated</div>
                <div className="mt-0.5 text-sm font-semibold text-ink-900">{formatDate(company.incorporated)}</div>
                {ageYears !== null && <div className="text-xs text-ink-400">{ageYears} years old</div>}
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] font-semibold uppercase text-ink-400">Paid-up Capital</div>
                <div className="mt-0.5 text-sm font-semibold text-ink-900">
                  {formatCapitalCompact(company.paid_up_capital_inr)}
                </div>
                <div className="text-xs text-ink-400">{formatCapitalExact(company.paid_up_capital_inr)}</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 sm:col-span-2">
                <div className="text-[11px] font-semibold uppercase text-ink-400">Sector Keyword (derived from name)</div>
                <div className="mt-0.5 text-sm font-semibold text-ink-900">{sector}</div>
              </div>
            </div>
          </section>

          {/* Registration Information (CIN Breakdown) */}
          {cinInfo && (
            <section>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-400">
                Registration Information (CIN)
              </h3>
              <div className="overflow-hidden rounded-lg border border-slate-200">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <th className="w-40 bg-slate-50 px-3 py-2 text-left font-medium text-ink-600">Listing</th>
                      <td className="px-3 py-2 text-ink-900">
                        {cinInfo.listingStatus} (<code className="font-mono text-xs">{cinInfo.listingCode}</code>)
                      </td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-3 py-2 text-left font-medium text-ink-600">NIC Code</th>
                      <td className="px-3 py-2 font-mono text-xs text-ink-900">{cinInfo.nicCode}</td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-3 py-2 text-left font-medium text-ink-600">State / RoC</th>
                      <td className="px-3 py-2 text-ink-900">
                        <code className="font-mono text-xs">{cinInfo.stateCode}</code> · {cinInfo.stateName}
                      </td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-3 py-2 text-left font-medium text-ink-600">Year</th>
                      <td className="px-3 py-2 font-mono text-xs text-ink-900">{cinInfo.incorporationYear}</td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-3 py-2 text-left font-medium text-ink-600">Company Class</th>
                      <td className="px-3 py-2 text-ink-900">{cinInfo.companyTypeLabel}</td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-3 py-2 text-left font-medium text-ink-600">Serial No.</th>
                      <td className="px-3 py-2 font-mono text-xs text-ink-900">{cinInfo.serial}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Similar / Duplicate Names */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink-400">
                Similar / Duplicate Names ({twinItems.length})
              </h3>
              {twins.exact.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onCompareGroup([company.company_number, ...twins.exact.slice(0, 3).map((c) => c.company_number)])
                  }
                  className="text-xs font-semibold text-brand-700 hover:underline"
                >
                  Compare twins &rarr;
                </button>
              )}
            </div>
            {twinItems.length === 0 ? (
              <p className="text-xs text-ink-400">No other companies share this exact or core name in the dataset.</p>
            ) : (
              <div className="space-y-2">
                {twinItems.map((tc) => {
                  const isExact = tc.name.toLowerCase() === company.name.toLowerCase();
                  return (
                    <button
                      key={tc.company_number}
                      type="button"
                      onClick={() => onOpenCompany(tc)}
                      className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-left transition-colors hover:border-brand-200 hover:bg-brand-50/60"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-ink-900">{tc.name}</span>
                        <StatusBadge status={tc.status} />
                      </div>
                      <div className="mt-1 text-xs text-ink-600">
                        {isExact && <strong className="text-brand-700">Exact duplicate · </strong>}
                        {tc.state} · {formatDate(tc.incorporated)} · {formatCapitalCompact(tc.paid_up_capital_inr)} ·{' '}
                        <span className="font-mono">{tc.company_number}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={() => onCopyCin(company.company_number)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink-900 hover:bg-slate-100"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            Copy Registration No.
          </button>
          <button
            type="button"
            onClick={onStartNewSearch}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Start new search
          </button>
        </div>
      </aside>
    </div>
  );
};
