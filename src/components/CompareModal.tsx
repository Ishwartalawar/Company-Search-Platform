import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { Company } from '../types/company';
import { decodeCin, extractSector, formatCapitalCompact, formatCapitalExact, formatDate } from '../utils/cin';
import { StatusBadge } from './StatusBadge';

interface CompareModalProps {
  companies: Company[];
  isOpen: boolean;
  onClose: () => void;
  onRemove: (cin: string) => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({ companies, isOpen, onClose, onRemove }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || companies.length < 2) return null;

  const rows: Array<{ label: string; raw: string[]; render: (c: Company) => React.ReactNode }> = [
    { label: 'Status', raw: companies.map((c) => c.status), render: (c) => <StatusBadge status={c.status} /> },
    { label: 'CIN', raw: companies.map((c) => c.company_number), render: (c) => <code className="font-mono text-xs">{c.company_number}</code> },
    { label: 'State', raw: companies.map((c) => c.state), render: (c) => c.state },
    { label: 'Sector', raw: companies.map((c) => extractSector(c.name)), render: (c) => extractSector(c.name) },
    { label: 'Former Name', raw: companies.map((c) => c.old_name || ''), render: (c) => c.old_name || <span className="text-ink-400">None</span> },
    { label: 'Incorporated', raw: companies.map((c) => c.incorporated), render: (c) => formatDate(c.incorporated) },
    {
      label: 'Paid-up Capital',
      raw: companies.map((c) => String(c.paid_up_capital_inr ?? '')),
      render: (c) => (
        <div>
          <div className="font-semibold text-ink-900">{formatCapitalCompact(c.paid_up_capital_inr)}</div>
          <div className="text-xs text-ink-400">{formatCapitalExact(c.paid_up_capital_inr)}</div>
        </div>
      ),
    },
    {
      label: 'Entity Class',
      raw: companies.map((c) => decodeCin(c.company_number)?.companyTypeCode ?? ''),
      render: (c) => decodeCin(c.company_number)?.companyTypeLabel ?? 'Unavailable',
    },
  ];

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-ink-900/50 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-modal-title"
        className="animate-pop-in flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-brand-700">Side-by-Side Comparison</div>
            <h2 id="compare-modal-title" className="text-lg font-bold text-ink-900">
              Distinguish Similar Companies
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-ink-600 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-5">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="w-40 px-3 py-3 text-xs font-semibold uppercase text-ink-400">Field</th>
                {companies.map((c) => (
                  <th key={c.company_number} className="px-3 py-3 align-top font-semibold text-ink-900">
                    <div>{c.name}</div>
                    <button
                      type="button"
                      onClick={() => onRemove(c.company_number)}
                      className="mt-1 text-xs font-medium text-brand-700 hover:underline"
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const differs = new Set(row.raw).size > 1;
                return (
                  <tr key={row.label} className={differs ? 'bg-brand-50/40' : ''}>
                    <th className="px-3 py-3 font-medium text-ink-600 whitespace-nowrap">
                      {row.label}
                      {differs && (
                        <span className="ml-1.5 rounded-full bg-brand-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand-700">
                          Diff
                        </span>
                      )}
                    </th>
                    {companies.map((c) => (
                      <td key={c.company_number} className="px-3 py-3 align-top text-ink-900">
                        {row.render(c)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
