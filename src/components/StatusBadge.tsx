import React from 'react';
import type { CompanyStatus } from '../types/company';

interface StatusBadgeProps {
  status: CompanyStatus;
}

function getStatusStyles(status: string): { wrapper: string; dot: string } {
  const s = status.toLowerCase();
  if (s === 'active') {
    return {
      wrapper: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      dot: 'bg-emerald-500',
    };
  }
  if (s === 'strike off') {
    return {
      wrapper: 'bg-red-50 text-red-800 border-red-200',
      dot: 'bg-red-500',
    };
  }
  if (s === 'amalgamated') {
    return {
      wrapper: 'bg-blue-50 text-blue-800 border-blue-200',
      dot: 'bg-blue-500',
    };
  }
  if (s === 'under liquidation') {
    return {
      wrapper: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-amber-500',
    };
  }
  return {
    wrapper: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  };
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const styles = getStatusStyles(status);
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${styles.wrapper}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} aria-hidden="true" />
      {status || 'Unavailable'}
    </span>
  );
};
