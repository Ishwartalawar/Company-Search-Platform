/**
 * CSV loader and validator powered by PapaParse.
 * Strictly loads the real CSV from public/data/companies.csv — never fabricates fallback data.
 */

import Papa from 'papaparse';
import type { Company } from '../types/company';

const REQUIRED_COLUMNS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const;

export interface ParsedCsvResult {
  companies: Company[];
  skippedRows: number;
  warnings: string[];
}

export class CsvLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CsvLoadError';
  }
}

/**
 * Parses raw CSV text with PapaParse, validates required columns, and sanitizes empty/missing cells.
 * Exported separately so automated tests can validate empty CSV, malformed headers, and missing values.
 */
export function parseCompaniesCsv(csvText: string): ParsedCsvResult {
  if (!csvText || !csvText.trim()) {
    throw new CsvLoadError('The CSV dataset file is empty. Place the valid FileSure CSV in public/data/companies.csv.');
  }

  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim().toLowerCase(),
  });

  const fields = parsed.meta.fields ?? [];
  const missingColumns = REQUIRED_COLUMNS.filter((col) => !fields.includes(col));
  if (missingColumns.length > 0) {
    throw new CsvLoadError(
      `CSV header is missing required column(s): ${missingColumns.join(', ')}. Found: ${fields.join(', ') || 'none'}.`
    );
  }

  const warnings: string[] = [];
  if (parsed.errors.length > 0) {
    const sample = parsed.errors[0]?.message ?? 'Malformed row';
    warnings.push(`CSV parser reported ${parsed.errors.length} warning(s): ${sample}`);
  }

  const seenCin = new Set<string>();
  const companies: Company[] = [];
  let skippedRows = 0;

  for (const row of parsed.data) {
    const companyNumber = String(row.company_number ?? '').trim();
    const name = String(row.name ?? '').trim();
    if (!companyNumber || !name) {
      skippedRows += 1;
      continue;
    }

    if (seenCin.has(companyNumber.toUpperCase())) {
      skippedRows += 1;
      warnings.push(`Skipped duplicate company_number: ${companyNumber}`);
      continue;
    }
    seenCin.add(companyNumber.toUpperCase());

    const rawCapital = String(row.paid_up_capital_inr ?? '').trim().replace(/,/g, '');
    const parsedCapital = rawCapital === '' ? null : Number(rawCapital);
    const capital = parsedCapital !== null && Number.isFinite(parsedCapital) ? parsedCapital : null;

    companies.push({
      company_number: companyNumber,
      name,
      old_name: String(row.old_name ?? '').trim(),
      state: String(row.state ?? '').trim() || 'Unknown',
      incorporated: String(row.incorporated ?? '').trim(),
      status: String(row.status ?? '').trim() || 'Unknown',
      paid_up_capital_inr: capital,
    });
  }

  if (companies.length === 0) {
    throw new CsvLoadError('CSV parsed successfully, but contained zero valid company records.');
  }

  return { companies, skippedRows, warnings };
}

/**
 * Fetches and parses public/data/companies.csv using Vite's BASE_URL
 * so asset paths work cleanly on localhost, Vercel, Netlify, and GitHub Pages.
 */
export async function loadCompaniesFromCsv(signal?: AbortSignal): Promise<ParsedCsvResult> {
  const csvUrl = `${import.meta.env.BASE_URL}data/companies.csv`;
  let response: Response;

  try {
    response = await fetch(csvUrl, { signal, cache: 'no-cache' });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new CsvLoadError('Could not load public/data/companies.csv. Please check your network connection or file path.');
  }

  if (!response.ok) {
    throw new CsvLoadError(
      `Failed to fetch company dataset (HTTP ${response.status}). Ensure public/data/companies.csv exists.`
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  const text = await response.text();

  // Guard against SPA fallback returning index.html instead of the CSV file
  if (contentType.includes('text/html') || text.trimStart().startsWith('<!doctype html')) {
    throw new CsvLoadError('public/data/companies.csv was not found (received HTML page instead of CSV data).');
  }

  return parseCompaniesCsv(text);
}
