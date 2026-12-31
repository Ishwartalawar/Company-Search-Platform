import { useCallback, useEffect, useMemo, useState } from 'react';
import { loadCompaniesFromCsv } from '../services/csvLoader';
import { buildSearchIndex, type CompanySearchIndex } from '../services/searchEngine';
import type { Company } from '../types/company';

interface UseCompaniesState {
  companies: Company[];
  index: CompanySearchIndex | null;
  loading: boolean;
  error: string | null;
  warnings: string[];
  skippedRows: number;
  reload: () => void;
}

/**
 * Loads the original 600-company CSV file via PapaParse and builds the Fuse.js search index once.
 */
export function useCompanies(): UseCompaniesState {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [skippedRows, setSkippedRows] = useState<number>(0);
  const [attempt, setAttempt] = useState<number>(0);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    loadCompaniesFromCsv(controller.signal)
      .then((res) => {
        setCompanies(res.companies);
        setWarnings(res.warnings);
        setSkippedRows(res.skippedRows);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const msg = err instanceof Error ? err.message : 'Unexpected error while loading CSV dataset.';
        setError(msg);
        setCompanies([]);
        setLoading(false);
      });

    return () => controller.abort();
  }, [attempt]);

  const index = useMemo(() => (companies.length > 0 ? buildSearchIndex(companies) : null), [companies]);

  return { companies, index, loading, error, warnings, skippedRows, reload };
}
