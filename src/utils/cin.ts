/**
 * Indian CIN decoder, derived sector/monogram helpers, and safe currency/date formatters.
 * Strictly derives values present inside the CSV fields — never fabricates company attributes.
 */

import type { Company, DecodedCin } from '../types/company';

export const STATE_CODE_MAP: Readonly<Record<string, string>> = {
  DL: 'Delhi',
  GJ: 'Gujarat',
  KA: 'Karnataka',
  KL: 'Kerala',
  MH: 'Maharashtra',
  RJ: 'Rajasthan',
  TG: 'Telangana',
  TN: 'Tamil Nadu',
  UP: 'Uttar Pradesh',
  WB: 'West Bengal',
};

export const STATE_TO_CODE: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(STATE_CODE_MAP).map(([code, name]) => [name, code])
);

const KNOWN_SECTORS = [
  'Agro',
  'Chemicals',
  'Electricals',
  'Foods',
  'Healthcare',
  'Infra',
  'Logistics',
  'Packaging',
  'Software',
  'Steels',
  'Textiles',
  'Trading',
] as const;

const CIN_REGEX = /^([LU])(\d{5})([A-Z]{2})(\d{4})(PTC|PLC|OPC|GOI|NPL|FLC|SGC|GAP|ULL|FTC)(\d{6})$/;

/**
 * Decodes a standard 21-character Indian CIN into its 6 official segments.
 */
export function decodeCin(cin: string | null | undefined): DecodedCin | null {
  if (!cin) return null;
  const raw = cin.trim().toUpperCase().replace(/[\s\-_]+/g, '');
  const match = CIN_REGEX.exec(raw);
  if (!match) return null;

  const [, listing, nicCode, stateCode, yearStr, companyTypeCode, serial] = match;
  return {
    raw,
    listingCode: listing as 'L' | 'U',
    listingStatus: listing === 'L' ? 'Listed' : 'Unlisted',
    nicCode,
    stateCode,
    stateName: STATE_CODE_MAP[stateCode] ?? stateCode,
    incorporationYear: Number(yearStr),
    companyTypeCode,
    companyTypeLabel:
      companyTypeCode === 'PLC'
        ? 'Public Limited (PLC)'
        : companyTypeCode === 'PTC'
          ? 'Private Limited (PTC)'
          : companyTypeCode,
    shortType: companyTypeCode === 'PLC' ? 'Public' : companyTypeCode === 'PTC' ? 'Private' : companyTypeCode,
    serial,
  };
}

/**
 * Extracts sector word literally contained in the company name (e.g. "Software", "Textiles").
 */
export function extractSector(name: string): string {
  const words = name
    .replace(/\(India\)/gi, ' ')
    .replace(/\b(India|Private|Limited|Pvt\.?|Ltd\.?)\b/gi, ' ')
    .trim()
    .split(/\s+/);

  for (const sector of KNOWN_SECTORS) {
    if (words.some((w) => w.toLowerCase() === sector.toLowerCase())) {
      return sector;
    }
  }
  return 'Other';
}

const AVATAR_PALETTES = [
  { bg: '#F3EDFF', fg: '#6D28D9' },
  { bg: '#EFF6FF', fg: '#1D4ED8' },
  { bg: '#ECFDF5', fg: '#047857' },
  { bg: '#FFF7ED', fg: '#C2410C' },
  { bg: '#FDF2F8', fg: '#BE185D' },
  { bg: '#F0FDFA', fg: '#0F766E' },
  { bg: '#FEFCE8', fg: '#A16207' },
  { bg: '#F1F5F9', fg: '#334155' },
] as const;

export function getCompanyMonogram(name: string): { initials: string; bg: string; fg: string } {
  const clean = name
    .replace(/\(India\)/gi, ' ')
    .replace(/\b(India|Private|Limited|Pvt\.?|Ltd\.?)\b/gi, ' ')
    .trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0]?.toUpperCase() ?? 'C';
  const second = parts[1]?.[0]?.toUpperCase() ?? parts[0]?.[1]?.toUpperCase() ?? '';
  let hash = 0;
  for (let i = 0; i < (parts[0] ?? name).length; i += 1) {
    hash = (hash * 31 + (parts[0] ?? name).charCodeAt(i)) >>> 0;
  }
  const palette = AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
  return { initials: first + second, bg: palette.bg, fg: palette.fg };
}

const inrFormatter = new Intl.NumberFormat('en-IN');

export function formatCapitalCompact(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount) || amount < 0) return 'Unavailable';
  if (amount >= 10_000_000) {
    const cr = amount / 10_000_000;
    return `₹${Number.isInteger(cr) ? cr : cr.toFixed(2).replace(/\.?0+$/, '')} Cr`;
  }
  if (amount >= 100_000) {
    const lakhs = amount / 100_000;
    return `₹${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(2).replace(/\.?0+$/, '')} L`;
  }
  return `₹${inrFormatter.format(amount)}`;
}

export function formatCapitalExact(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount) || amount < 0) return 'Unavailable';
  return `₹${inrFormatter.format(amount)}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(isoDate: string): string {
  if (!isoDate) return 'Unavailable';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!m) return isoDate;
  const monthName = MONTHS[Number(m[2]) - 1] ?? m[2];
  return `${Number(m[3])} ${monthName} ${m[1]}`;
}

export function getCompanyAgeYears(isoDate: string, ref = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!m) return null;
  let years = ref.getFullYear() - Number(m[1]);
  const monthDiff = ref.getMonth() - (Number(m[2]) - 1);
  if (monthDiff < 0 || (monthDiff === 0 && ref.getDate() < Number(m[3]))) {
    years -= 1;
  }
  return years < 0 ? 0 : years;
}

export function companiesToCsv(companies: Company[]): string {
  const headers = [
    'company_number',
    'name',
    'old_name',
    'state',
    'incorporated',
    'status',
    'paid_up_capital_inr',
  ];
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = [headers.join(',')];
  for (const c of companies) {
    rows.push(
      [
        c.company_number,
        c.name,
        c.old_name,
        c.state,
        c.incorporated,
        c.status,
        c.paid_up_capital_inr ?? '',
      ]
        .map(esc)
        .join(',')
    );
  }
  return rows.join('\r\n');
}
