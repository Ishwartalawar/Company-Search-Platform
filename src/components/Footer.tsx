import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-ink-400 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <span className="font-bold tracking-wide text-ink-900">FILESURE</span>
          <span className="mx-2 text-slate-300">|</span>
          <span>
            Intelligent Company Search Platform built over the 600 fictional sample companies provided by FileSure (not live MCA filings).
          </span>
        </div>
        <div className="whitespace-nowrap">
          &copy; {new Date().getFullYear()} FileSure Demo Project
        </div>
      </div>
    </footer>
  );
};
