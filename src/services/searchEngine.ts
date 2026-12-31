/**
 * Intelligent Hybrid Company Search Engine (Pure TypeScript, separate from UI).
 *
 * CRITICAL GUARANTEE — STRICT EXACT REGISTRATION NUMBER (CIN) MATCHING:
 *   When the user selects searchType === 'cin' OR enters a CIN-like registration number
 *   in 'all' mode:
 *     - Performs STRICT exact comparison only after harmless trim + uppercase normalization.
 *     - NEVER removes meaningful characters or leading zeros.
 *     - NEVER uses fuzzy matching, partial matching, or company-name fallback.
 *     - Returns zero results (exactCinNotFound: true) if no exact registration number matches.
 *
 * For company name & previous name searches:
 *   1. Exact current company name (score 100)
 *   2. Exact previous company name (score 96)
 *   3. Strong partial / core / reordered current company name (scores 80–94)
 *   4. Strong partial / core / reordered previous company name (scores 76–90)
 *   5. Relevant fuzzy match via Damerau–Levenshtein & Fuse.js (scores 30–75)
 */

import Fuse from 'fuse.js';
import type {
  Company,
  DecodedCin,
  MatchedField,
  MatchReason,
  SearchExecutionResult,
  SearchFilters,
  SearchResultItem,
  SearchType,
  SortOption,
  TwinGroup,
} from '../types/company';
import { decodeCin, extractSector } from '../utils/cin';

export const MAX_QUERY_LENGTH = 120;

const ABBREVIATION_MAP: Readonly<Record<string, string>> = {
  pvt: 'private',
  pv: 'private',
  ltd: 'limited',
  lmtd: 'limited',
  ind: 'india',
  co: 'company',
  corp: 'corporation',
  intl: 'international',
  tech: 'technology',
  chem: 'chemicals',
  chemical: 'chemicals',
  elec: 'electricals',
  electrical: 'electricals',
  log: 'logistics',
  logistic: 'logistics',
  pack: 'packaging',
  pkg: 'packaging',
  text: 'textiles',
  textile: 'textiles',
  food: 'foods',
  steel: 'steels',
  hc: 'healthcare',
  health: 'healthcare',
  sw: 'software',
  soft: 'software',
  trd: 'trading',
  trade: 'trading',
  agri: 'agro',
};

const LEGAL_STOP_WORDS = new Set(['private', 'limited', 'india', 'company', 'and', 'the', 'of']);

export function normalizeText(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(raw: string, expand = true): string[] {
  const norm = normalizeText(raw);
  if (!norm) return [];
  const parts = norm.split(' ').filter(Boolean);
  return expand ? parts.map((t) => ABBREVIATION_MAP[t] ?? t) : parts;
}

function getCoreTokens(tokens: string[]): string[] {
  return tokens.filter((t) => !LEGAL_STOP_WORDS.has(t));
}

/**
 * Safe normalization for registration numbers:
 * ONLY trims leading/trailing whitespace and converts letters to uppercase.
 * Never strips meaningful characters, hyphens, punctuation, or leading zeros.
 */
export function normalizeExactRegistrationNumber(raw: string): string {
  return raw.trim().toUpperCase();
}

/**
 * Detects whether a query entered in 'all' mode looks like a company registration number.
 * Examples that trigger strict exact CIN mode:
 *   - U63241UP2023PTC100000 (standard 21-char CIN)
 *   - ABC123456 (alphanumeric registration code with digits and no spaces)
 *   - 100411 (digits-only registration number)
 */
export function isRegistrationNumberQuery(raw: string): boolean {
  const clean = normalizeExactRegistrationNumber(raw);
  if (!clean || /\s/.test(clean)) return false;

  // Standard Indian CIN pattern (exact or near-exact length with digits)
  if (/^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(clean)) return true;

  // General alphanumeric registration identifier (contains both letters & digits, e.g. ABC123456, U63241UP...)
  if (/^[A-Z0-9]+$/.test(clean) && /[A-Z]/.test(clean) && /\d/.test(clean) && clean.length >= 6) return true;

  // Pure numeric identifier (e.g. 100411)
  if (/^\d{4,}$/.test(clean)) return true;

  return false;
}

/**
 * Restricted Damerau–Levenshtein distance with early exit.
 * Treats adjacent character transpositions (e.g., "paek" -> "peak") as distance 1.
 */
export function damerauLevenshtein(a: string, b: string, maxDist = 4): number {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (la === 0) return lb;
  if (lb === 0) return la;

  const prev2 = new Int32Array(lb + 1);
  const prev = new Int32Array(lb + 1);
  const curr = new Int32Array(lb + 1);
  for (let j = 0; j <= lb; j += 1) prev[j] = j;

  for (let i = 1; i <= la; i += 1) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);

    for (let j = 1; j <= lb; j += 1) {
      const cb = b.charCodeAt(j - 1);
      const cost = ca === cb ? 0 : 1;
      let val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && ca === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === cb) {
        val = Math.min(val, prev2[j - 2] + 1);
      }
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }

    if (rowMin > maxDist) return maxDist + 1;
    prev2.set(prev);
    prev.set(curr);
  }
  return prev[lb];
}

interface IndexedCompany {
  id: number;
  company: Company;
  sector: string;
  decodedCin: DecodedCin | null;
  cinExact: string;
  nameNorm: string;
  nameCore: string;
  nameCompact: string;
  nameTokens: string[];
  nameCoreTokens: string[];
  oldNameNorm: string;
  oldNameCore: string;
  oldNameCompact: string;
  oldNameTokens: string[];
  oldNameCoreTokens: string[];
  exactNameKey: string;
  exactTwinCount: number;
  familyKey: string;
}

export interface CompanySearchIndex {
  records: IndexedCompany[];
  cinMap: Map<string, IndexedCompany>;
  fuseName: Fuse<IndexedCompany>;
  fuseOldName: Fuse<IndexedCompany>;
  states: string[];
  statuses: string[];
  vocabulary: string[];
  twinGroups: TwinGroup[];
  totalCount: number;
  renamedCount: number;
  twinCompanyCount: number;
}

/**
 * Builds the immutable search index, exact CIN hash map, and separate Fuse.js instances
 * for current and previous company names. Registration numbers are NEVER indexed in Fuse.js.
 */
export function buildSearchIndex(companies: Company[]): CompanySearchIndex {
  const exactCounts = new Map<string, number>();
  const statesSet = new Set<string>();
  const statusesSet = new Set<string>();
  const vocabFreq = new Map<string, number>();
  const cinMap = new Map<string, IndexedCompany>();

  for (const c of companies) {
    const k = c.name.toLowerCase().trim();
    exactCounts.set(k, (exactCounts.get(k) ?? 0) + 1);
    statesSet.add(c.state);
    statusesSet.add(c.status);
    for (const tok of getCoreTokens(tokenize(c.name))) {
      if (tok.length >= 4) vocabFreq.set(tok, (vocabFreq.get(tok) ?? 0) + 1);
    }
    if (c.old_name) {
      for (const tok of getCoreTokens(tokenize(c.old_name))) {
        if (tok.length >= 4) vocabFreq.set(tok, (vocabFreq.get(tok) ?? 0) + 1);
      }
    }
  }

  const records: IndexedCompany[] = companies.map((company, id) => {
    const nameTokens = tokenize(company.name, true);
    const nameCoreTokens = getCoreTokens(nameTokens);
    const oldNameTokens = company.old_name ? tokenize(company.old_name, true) : [];
    const oldNameCoreTokens = getCoreTokens(oldNameTokens);
    const cinExact = normalizeExactRegistrationNumber(company.company_number);
    const exactNameKey = company.name.toLowerCase().trim();

    const record: IndexedCompany = {
      id,
      company,
      sector: extractSector(company.name),
      decodedCin: decodeCin(company.company_number),
      cinExact,
      nameNorm: nameTokens.join(' '),
      nameCore: nameCoreTokens.join(' '),
      nameCompact: nameCoreTokens.join(''),
      nameTokens,
      nameCoreTokens,
      oldNameNorm: oldNameTokens.join(' '),
      oldNameCore: oldNameCoreTokens.join(' '),
      oldNameCompact: oldNameCoreTokens.join(''),
      oldNameTokens,
      oldNameCoreTokens,
      exactNameKey,
      exactTwinCount: exactCounts.get(exactNameKey) ?? 1,
      familyKey: nameCoreTokens.join(' '),
    };

    if (cinExact) cinMap.set(cinExact, record);
    return record;
  });

  // Separate Fuse.js indexes so 'name' and 'old_name' searches never leak across each other
  // and registration numbers are strictly excluded from fuzzy matching.
  const fuseOptions = {
    includeScore: true,
    includeMatches: true,
    shouldSort: true,
    ignoreLocation: true,
    minMatchCharLength: 2,
    threshold: 0.34,
    distance: 100,
  };

  const fuseName = new Fuse(records, {
    ...fuseOptions,
    keys: [
      { name: 'nameCore', weight: 1.0 },
      { name: 'nameNorm', weight: 0.85 },
    ],
  });

  const fuseOldName = new Fuse(
    records.filter((r) => Boolean(r.oldNameNorm)),
    {
      ...fuseOptions,
      keys: [
        { name: 'oldNameCore', weight: 1.0 },
        { name: 'oldNameNorm', weight: 0.85 },
      ],
    }
  );

  const preferredOrder = ['Active', 'Strike Off', 'Amalgamated', 'Under Liquidation'];
  const statuses = preferredOrder.filter((s) => statusesSet.has(s));
  for (const s of statusesSet) {
    if (!statuses.includes(s)) statuses.push(s);
  }
  const states = [...statesSet].sort((a, b) => a.localeCompare(b));
  const vocabulary = [...vocabFreq.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word);

  const twinBuckets = new Map<string, Company[]>();
  for (const r of records) {
    if (r.exactTwinCount > 1) {
      const bucket = twinBuckets.get(r.exactNameKey) ?? [];
      bucket.push(r.company);
      twinBuckets.set(r.exactNameKey, bucket);
    }
  }
  const twinGroups: TwinGroup[] = [...twinBuckets.values()]
    .map((list) => ({
      name: list[0].name,
      count: list.length,
      states: [...new Set(list.map((c) => c.state))],
      companies: [...list].sort((a, b) => a.state.localeCompare(b.state) || a.incorporated.localeCompare(b.incorporated)),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    records,
    cinMap,
    fuseName,
    fuseOldName,
    states,
    statuses,
    vocabulary,
    twinGroups,
    totalCount: companies.length,
    renamedCount: records.filter((r) => Boolean(r.company.old_name)).length,
    twinCompanyCount: records.filter((r) => r.exactTwinCount > 1).length,
  };
}

function maxEditsForLength(len: number): number {
  if (len <= 2) return 0;
  if (len <= 4) return 1;
  if (len <= 8) return 2;
  return 3;
}

interface FieldEval {
  score: number; // 0..100
  kind: 'exact' | 'core' | 'token' | 'fuzzy';
  matchedTokens: string[];
}

function evaluateTokens(
  queryCanonical: string,
  queryCoreTokens: string[],
  queryAllTokens: string[],
  queryCompact: string,
  targetNorm: string,
  targetCore: string,
  targetCompact: string,
  targetTokens: string[],
  targetCoreTokens: string[]
): FieldEval | null {
  if (!targetNorm) return null;

  if (targetNorm === queryCanonical) {
    return { score: 100, kind: 'exact', matchedTokens: targetTokens };
  }
  if (queryCoreTokens.length > 0 && targetCore === queryCoreTokens.join(' ')) {
    return { score: 94, kind: 'core', matchedTokens: queryCoreTokens };
  }
  if (queryCompact.length >= 4 && targetCompact === queryCompact) {
    return { score: 92, kind: 'core', matchedTokens: targetCoreTokens };
  }

  const activeQuery = queryCoreTokens.length > 0 ? queryCoreTokens : queryAllTokens;
  const targetPool = queryCoreTokens.length > 0 ? targetCoreTokens : targetTokens;
  const consumed = new Set<number>();
  const matchedTokens = new Set<string>();
  let totalWeight = 0;
  let weightedScore = 0;
  let strongMatches = 0;
  let anyFuzzy = false;

  // Recover split compound words (e.g., "Blue Peak" -> "bluepeak")
  for (let i = 0; i < activeQuery.length - 1; i += 1) {
    const joined = activeQuery[i] + activeQuery[i + 1];
    if (joined.length >= 5) {
      const hit = targetPool.find((t) => t === joined || (t.startsWith(joined) && joined.length >= 5));
      if (hit) {
        totalWeight += 1.6;
        weightedScore += 1.6 * 0.95;
        strongMatches += 1;
        matchedTokens.add(hit);
        consumed.add(i);
        consumed.add(i + 1);
        i += 1;
      }
    }
  }

  for (let i = 0; i < activeQuery.length; i += 1) {
    if (consumed.has(i)) continue;
    const qt = activeQuery[i];
    const weight = qt.length >= 6 ? 1.25 : 1.0;
    totalWeight += weight;

    let best = 0;
    let bestTok = '';
    let bestFuzzy = false;
    const maxD = maxEditsForLength(qt.length);

    for (const tt of targetPool) {
      if (qt === tt) {
        best = 1.0;
        bestTok = tt;
        bestFuzzy = false;
        break;
      }
      if (qt.length >= 2 && tt.startsWith(qt)) {
        const s = 0.8 + 0.14 * (qt.length / tt.length);
        if (s > best) {
          best = s;
          bestTok = tt;
          bestFuzzy = false;
        }
        continue;
      }
      if (maxD === 0) continue;
      const d = damerauLevenshtein(qt, tt, maxD);
      if (d <= maxD) {
        if (qt.length <= 4 && d === 1 && qt[0] !== tt[0] && !(qt[0] === tt[1] && qt[1] === tt[0])) continue;
        const s = Math.max(0.5, 0.9 - (d / Math.max(qt.length, tt.length)) * 1.15);
        if (s > best) {
          best = s;
          bestTok = tt;
          bestFuzzy = true;
        }
      }
    }

    // Joined compound words (e.g., "bluepeaksoftware")
    if (best < 0.5 && qt.length >= 7) {
      const contained = targetCoreTokens.filter((t) => t.length >= 4 && qt.includes(t));
      if (contained.length >= 2) {
        best = 0.88;
        bestTok = contained[0];
        contained.forEach((c) => matchedTokens.add(c));
      }
    }

    if (best >= 0.5) {
      strongMatches += 1;
      weightedScore += best * weight;
      if (bestFuzzy) anyFuzzy = true;
      if (bestTok) matchedTokens.add(bestTok);
    }
  }

  const effCount = activeQuery.length - consumed.size / 2;
  if (effCount <= 0 || strongMatches === 0 || strongMatches < effCount) return null;

  const avg = weightedScore / totalWeight;
  let score = anyFuzzy ? avg * 74 : avg * 86 + (targetNorm.includes(queryCanonical) ? 5 : 0);
  if (!anyFuzzy) score = Math.min(91, score);

  return {
    score: Math.round(score * 10) / 10,
    kind: anyFuzzy ? 'fuzzy' : 'token',
    matchedTokens: [...matchedTokens],
  };
}

function buildSuggestions(coreTokens: string[], vocabulary: string[], limit = 4): string[] {
  if (!coreTokens.length) return [];
  const corrected: string[] = [];
  const singles: string[] = [];
  const seen = new Set<string>();
  let changed = false;

  for (const qt of coreTokens) {
    if (qt.length < 3) {
      corrected.push(qt);
      continue;
    }
    let bestWord = qt;
    let bestDist = Infinity;
    for (const word of vocabulary) {
      const maxD = Math.min(4, Math.max(2, Math.floor(qt.length * 0.45)));
      const d = damerauLevenshtein(qt, word, maxD);
      if (d <= maxD && d < bestDist) {
        bestDist = d;
        bestWord = word;
        if (d === 0) break;
      }
    }
    if (bestWord !== qt) {
      changed = true;
      if (!seen.has(bestWord)) {
        seen.add(bestWord);
        singles.push(bestWord[0].toUpperCase() + bestWord.slice(1));
      }
    }
    corrected.push(bestWord);
  }

  if (changed && coreTokens.length >= 2) {
    const joined = corrected.map((w) => (w ? w[0].toUpperCase() + w.slice(1) : '')).join(' ');
    return [joined, ...singles.filter((s) => s.toLowerCase() !== joined.toLowerCase())].slice(0, limit);
  }
  return singles.slice(0, limit);
}

function sortResults(items: SearchResultItem[], sort: SortOption, hasQuery: boolean): void {
  const effective: SortOption = sort === 'relevance' && !hasQuery ? 'name-asc' : sort;
  items.sort((a, b) => {
    switch (effective) {
      case 'relevance':
        if (b.score !== a.score) return b.score - a.score;
        if (a.company.status === 'Active' && b.company.status !== 'Active') return -1;
        if (b.company.status === 'Active' && a.company.status !== 'Active') return 1;
        return (
          a.company.name.localeCompare(b.company.name) ||
          a.company.company_number.localeCompare(b.company.company_number)
        );
      case 'name-asc':
        return (
          a.company.name.localeCompare(b.company.name) ||
          a.company.state.localeCompare(b.company.state) ||
          a.company.company_number.localeCompare(b.company.company_number)
        );
      case 'name-desc':
        return (
          b.company.name.localeCompare(a.company.name) ||
          a.company.state.localeCompare(b.company.state) ||
          a.company.company_number.localeCompare(b.company.company_number)
        );
      case 'newest':
        return (
          (b.company.incorporated || '').localeCompare(a.company.incorporated || '') ||
          a.company.company_number.localeCompare(b.company.company_number)
        );
      case 'oldest':
        return (
          (a.company.incorporated || '').localeCompare(b.company.incorporated || '') ||
          a.company.company_number.localeCompare(b.company.company_number)
        );
      case 'capital-desc':
        return (
          (b.company.paid_up_capital_inr ?? -1) - (a.company.paid_up_capital_inr ?? -1) ||
          a.company.company_number.localeCompare(b.company.company_number)
        );
      case 'capital-asc':
        return (
          (a.company.paid_up_capital_inr ?? Number.MAX_SAFE_INTEGER) -
            (b.company.paid_up_capital_inr ?? Number.MAX_SAFE_INTEGER) ||
          a.company.company_number.localeCompare(b.company.company_number)
        );
    }
  });
}

function buildItem(
  r: IndexedCompany,
  score: number,
  matchReason: MatchReason,
  matchLabel: string,
  matchedField: MatchedField,
  highlightTerms: string[]
): SearchResultItem {
  return {
    company: r.company,
    sector: r.sector,
    decodedCin: r.decodedCin,
    score: Math.round(score),
    matchReason,
    matchLabel,
    matchedField,
    highlightTerms,
    exactTwinCount: r.exactTwinCount,
  };
}

/**
 * Deterministic ranking tiers:
 *   1. Exact current company name -> 100
 *   2. Exact previous company name -> 96
 *   3. Strong partial / core current company name -> 80–94
 *   4. Strong partial / core previous company name -> 76–90
 *   5. Relevant fuzzy company name / previous name -> 30–75
 */
function scoreRecordByNameFields(
  r: IndexedCompany,
  queryCanonical: string,
  queryCoreTokens: string[],
  queryAllTokens: string[],
  queryCompact: string,
  searchType: Exclude<SearchType, 'cin'>
): SearchResultItem | null {
  const checkCurrent = searchType === 'all' || searchType === 'name';
  const checkOld = searchType === 'all' || searchType === 'old_name';

  const nameEval = checkCurrent
    ? evaluateTokens(
        queryCanonical,
        queryCoreTokens,
        queryAllTokens,
        queryCompact,
        r.nameNorm,
        r.nameCore,
        r.nameCompact,
        r.nameTokens,
        r.nameCoreTokens
      )
    : null;

  const oldEval =
    checkOld && r.oldNameNorm
      ? evaluateTokens(
          queryCanonical,
          queryCoreTokens,
          queryAllTokens,
          queryCompact,
          r.oldNameNorm,
          r.oldNameCore,
          r.oldNameCompact,
          r.oldNameTokens,
          r.oldNameCoreTokens
        )
      : null;

  if (!nameEval && !oldEval) return null;

  const currentScore = nameEval ? nameEval.score : 0;
  // Previous name scores 4 points lower at equivalent tiers so exact current name (100) beats exact old name (96)
  const previousScore = oldEval ? Math.max(1, oldEval.score - 4) : 0;

  if (nameEval && oldEval && Math.abs(currentScore - previousScore) <= 10) {
    return buildItem(
      r,
      Math.max(currentScore, previousScore),
      'both',
      'Matched Name & Previous Name',
      'both',
      [...new Set([...nameEval.matchedTokens, ...oldEval.matchedTokens])]
    );
  }

  if (oldEval && previousScore > currentScore) {
    const reason: MatchReason =
      oldEval.kind === 'exact'
        ? 'old-name-exact'
        : oldEval.kind === 'core'
          ? 'old-name-core'
          : oldEval.kind === 'fuzzy'
            ? 'old-name-fuzzy'
            : 'old-name-token';
    const label =
      oldEval.kind === 'exact' || oldEval.kind === 'core'
        ? 'Previous Name Match'
        : oldEval.kind === 'fuzzy'
          ? 'Previous Name (Fuzzy Match)'
          : 'Previous Name Match';
    return buildItem(r, previousScore, reason, label, 'old_name', oldEval.matchedTokens);
  }

  if (nameEval) {
    const reason: MatchReason =
      nameEval.kind === 'exact'
        ? 'name-exact'
        : nameEval.kind === 'core'
          ? 'name-core'
          : nameEval.kind === 'fuzzy'
            ? 'name-fuzzy'
            : 'name-token';
    const label =
      nameEval.kind === 'exact'
        ? 'Exact Name Match'
        : nameEval.kind === 'core'
          ? 'Strong Core Name Match'
          : nameEval.kind === 'fuzzy'
            ? 'Fuzzy Name Match'
            : 'Partial Name Match';
    return buildItem(r, currentScore, reason, label, 'name', nameEval.matchedTokens);
  }

  return null;
}

const CIN_CONFUSABLES: Readonly<Record<string, string>> = {
  O: '0',
  Q: '0',
  I: '1',
  L: '1',
  S: '5',
  B: '8',
  Z: '2',
};

function foldCinConfusables(value: string): string {
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    out += CIN_CONFUSABLES[value[i]] ?? value[i];
  }
  return out;
}

/**
 * Finds close company-number (CIN) suggestions when a strict exact lookup finds zero matches.
 * Kept strictly separate from `results` so exact-CIN behavior never returns fuzzy/partial records
 * as primary matches, while still helping users recover from spelling/OCR typos, missing digits,
 * or 6-digit registration serial numbers.
 */
export function findCloseCompanyNumbers(
  index: CompanySearchIndex,
  rawQuery: string,
  limit = 5
): SearchResultItem[] {
  const cleaned = rawQuery.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length < 4) return [];

  const foldedQuery = foldCinConfusables(cleaned);
  const scored: Array<{ r: IndexedCompany; score: number; label: string }> = [];

  for (const r of index.records) {
    if (r.cinExact === cleaned) continue; // Exact hits are handled by cinMap

    const foldedTarget = foldCinConfusables(r.cinExact);
    const serial = r.cinExact.slice(-6);

    if (/^\d{4,6}$/.test(cleaned) && serial === cleaned) {
      scored.push({ r, score: 96, label: 'Matching registration serial' });
      continue;
    }

    if (cleaned.length >= 4 && r.cinExact.includes(cleaned)) {
      scored.push({ r, score: 90, label: 'Contains entered CIN segment' });
      continue;
    }

    if (cleaned.length >= 16 && foldedTarget === foldedQuery) {
      scored.push({ r, score: 92, label: 'Similar characters (e.g. O/0, I/1)' });
      continue;
    }

    if (cleaned.length >= 15) {
      const dist = damerauLevenshtein(foldedQuery, foldedTarget, 3);
      if (dist <= 3) {
        scored.push({
          r,
          score: 88 - dist * 8,
          label: `${dist} ${dist === 1 ? 'character' : 'characters'} different`,
        });
        continue;
      }
    } else if (/^\d{6}$/.test(cleaned)) {
      const sDist = damerauLevenshtein(cleaned, serial, 1);
      if (sDist === 1) {
        scored.push({ r, score: 78, label: '1 digit off in serial' });
      }
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || a.r.company.company_number.localeCompare(b.r.company.company_number))
    .slice(0, limit)
    .map(({ r, score, label }) => buildItem(r, score, 'cin-exact', label, 'company_number', []));
}

/**
 * Executes a deterministic, non-destructive search + filter + sort over the CompanySearchIndex.
 */
export function executeSearch(index: CompanySearchIndex, filters: SearchFilters): SearchExecutionResult {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const trimmed = (filters.query ?? '').trim();
  const truncated = trimmed.length > MAX_QUERY_LENGTH;
  const effectiveQuery = truncated ? trimmed.slice(0, MAX_QUERY_LENGTH) : trimmed;
  const hasQuery = effectiveQuery.length > 0;
  const searchType: SearchType = filters.searchType ?? 'all';

  // Determine whether this query MUST run in strict exact registration number mode
  const treatAsExactCin =
    hasQuery && (searchType === 'cin' || (searchType === 'all' && isRegistrationNumberQuery(effectiveQuery)));

  const candidateMap = new Map<number, SearchResultItem>();
  let usedPartialFallback = false;
  let exactCinNotFound = false;
  let closeCinMatches: SearchResultItem[] = [];
  let noSearchableTerms = false;

  const queryAllTokens = hasQuery && !treatAsExactCin ? tokenize(effectiveQuery, true) : [];
  const queryCoreTokens = getCoreTokens(queryAllTokens);

  if (!hasQuery) {
    for (const r of index.records) {
      candidateMap.set(r.id, buildItem(r, 0, 'browse', '', 'none', []));
    }
  } else if (treatAsExactCin) {
    // STRICT EXACT MATCH ONLY — NO fuzzy, NO partial, NO name fallback in primary results!
    const exactKey = normalizeExactRegistrationNumber(effectiveQuery);
    const match = index.cinMap.get(exactKey);
    if (match) {
      candidateMap.set(
        match.id,
        buildItem(match, 100, 'cin-exact', 'Exact Registration Number Match', 'company_number', [exactKey])
      );
    } else {
      exactCinNotFound = true;
      closeCinMatches = findCloseCompanyNumbers(index, effectiveQuery, 5);
    }
  } else if (queryAllTokens.length === 0) {
    noSearchableTerms = true;
  } else {
    const queryCanonical = queryAllTokens.join(' ');
    const queryCompact = (queryCoreTokens.length > 0 ? queryCoreTokens : queryAllTokens).join('');

    for (const r of index.records) {
      const hit = scoreRecordByNameFields(
        r,
        queryCanonical,
        queryCoreTokens,
        queryAllTokens,
        queryCompact,
        searchType as Exclude<SearchType, 'cin'>
      );
      if (hit) candidateMap.set(r.id, hit);
    }

    // Fuse.js fuzzy fallback ONLY when deterministic matching returned zero hits.
    if (candidateMap.size === 0) {
      const fuseQuery = queryCoreTokens.length > 0 ? queryCoreTokens.join(' ') : queryCanonical;
      const fuseHits =
        searchType === 'name'
          ? index.fuseName.search(fuseQuery, { limit: 25 })
          : searchType === 'old_name'
            ? index.fuseOldName.search(fuseQuery, { limit: 25 })
            : [
                ...index.fuseName.search(fuseQuery, { limit: 20 }).map((h) => ({ ...h, isOld: false })),
                ...index.fuseOldName.search(fuseQuery, { limit: 20 }).map((h) => ({ ...h, isOld: true })),
              ];

      // Strict threshold prevents irrelevant noise
      const usable = fuseHits
        .filter((h) => (h.score ?? 1) <= 0.34)
        .sort((a, b) => (a.score ?? 1) - (b.score ?? 1));

      if (usable.length > 0) {
        usedPartialFallback = true;
        const terms = (queryCoreTokens.length ? queryCoreTokens : queryAllTokens).filter((t) => t.length >= 2);
        for (const hit of usable) {
          const r = hit.item;
          if (candidateMap.has(r.id)) continue;
          const isOld =
            searchType === 'old_name' || ('isOld' in hit && Boolean((hit as { isOld?: boolean }).isOld));
          const relevance = Math.max(30, Math.round((1 - (hit.score ?? 0.34)) * (isOld ? 70 : 75)));
          candidateMap.set(
            r.id,
            buildItem(
              r,
              relevance,
              isOld ? 'old-name-fuzzy' : 'name-fuzzy',
              isOld ? 'Previous Name (Fuzzy Match)' : 'Fuzzy Name Match',
              isOld ? 'old_name' : 'name',
              terms
            )
          );
        }
      }
    }
  }

  const allQueryMatches = [...candidateMap.values()];

  // Non-destructive dynamic filtering
  const stateFilter = filters.state && filters.state !== 'ALL' ? filters.state : '';
  const statusFilter = filters.status && filters.status !== 'ALL' ? filters.status : '';
  const stateCounts: Record<string, number> = Object.fromEntries(index.states.map((s) => [s, 0]));
  const statusCounts: Record<string, number> = Object.fromEntries(index.statuses.map((s) => [s, 0]));

  const filtered: SearchResultItem[] = [];
  for (const item of allQueryMatches) {
    const c = item.company;
    const okState = !stateFilter || c.state === stateFilter;
    const okStatus = !statusFilter || c.status === statusFilter;
    const okRenamed = !filters.renamedOnly || Boolean(c.old_name);
    const okTwins = !filters.twinsOnly || item.exactTwinCount > 1;

    if (okStatus && okRenamed && okTwins) stateCounts[c.state] = (stateCounts[c.state] ?? 0) + 1;
    if (okState && okRenamed && okTwins) statusCounts[c.status] = (statusCounts[c.status] ?? 0) + 1;
    if (okState && okStatus && okRenamed && okTwins) filtered.push(item);
  }

  sortResults(filtered, filters.sort, hasQuery);

  const visibleNameCounts = new Map<string, number>();
  for (const it of filtered) {
    const k = it.company.name.toLowerCase().trim();
    visibleNameCounts.set(k, (visibleNameCounts.get(k) ?? 0) + 1);
  }
  const hasVisibleDuplicates = [...visibleNameCounts.values()].some((v) => v > 1);

  const suggestions =
    hasQuery && !treatAsExactCin && allQueryMatches.length === 0
      ? buildSuggestions(queryCoreTokens.length ? queryCoreTokens : queryAllTokens, index.vocabulary)
      : [];

  const elapsedMs = Math.max(0.1, (typeof performance !== 'undefined' ? performance.now() : Date.now()) - start);

  return {
    results: filtered,
    totalMatches: filtered.length,
    unfilteredMatches: allQueryMatches.length,
    hasQuery,
    effectiveQuery,
    searchType,
    truncated,
    maxQueryLength: MAX_QUERY_LENGTH,
    isCinQuery: treatAsExactCin,
    exactCinNotFound,
    closeCinMatches,
    noSearchableTerms,
    usedPartialFallback,
    hasVisibleDuplicates,
    suggestions,
    facets: {
      states: stateCounts,
      statuses: statusCounts,
    },
    elapsedMs,
  };
}

/**
 * Quick Lookup: strict exact match for registration numbers; exact-first match for company names.
 */
export function quickLookupCompany(
  index: CompanySearchIndex,
  rawQuery: string,
  mode: 'cin' | 'name'
): { matches: SearchResultItem[]; exactCinNotFound: boolean; closeCinMatches: SearchResultItem[] } {
  const clean = rawQuery.trim();
  if (!clean) return { matches: [], exactCinNotFound: false, closeCinMatches: [] };

  if (mode === 'cin') {
    const exactKey = normalizeExactRegistrationNumber(clean);
    const hit = index.cinMap.get(exactKey);
    if (!hit) {
      return {
        matches: [],
        exactCinNotFound: true,
        closeCinMatches: findCloseCompanyNumbers(index, clean, 5),
      };
    }
    return {
      matches: [
        buildItem(hit, 100, 'cin-exact', 'Exact Registration Number Match', 'company_number', [exactKey]),
      ],
      exactCinNotFound: false,
      closeCinMatches: [],
    };
  }

  // Exact-first company name lookup
  const norm = normalizeText(clean);
  const exactHits = index.records.filter(
    (r) => normalizeText(r.company.name) === norm || (r.company.old_name && normalizeText(r.company.old_name) === norm)
  );
  if (exactHits.length > 0) {
    return {
      matches: exactHits.map((r) => {
        const isCurrent = normalizeText(r.company.name) === norm;
        return buildItem(
          r,
          isCurrent ? 100 : 96,
          isCurrent ? 'name-exact' : 'old-name-exact',
          isCurrent ? 'Exact Name Match' : 'Exact Previous Name Match',
          isCurrent ? 'name' : 'old_name',
          tokenize(clean, true)
        );
      }),
      exactCinNotFound: false,
      closeCinMatches: [],
    };
  }

  // Fall back to regular name search only for Quick Lookup "name" mode
  const res = executeSearch(index, {
    query: clean,
    searchType: 'all',
    state: 'ALL',
    status: 'ALL',
    renamedOnly: false,
    twinsOnly: false,
    sort: 'relevance',
  });
  return { matches: res.results.slice(0, 8), exactCinNotFound: false, closeCinMatches: [] };
}

export function findNearTwins(index: CompanySearchIndex, target: Company): { exact: Company[]; related: Company[] } {
  const exactKey = target.name.toLowerCase().trim();
  const famKey = getCoreTokens(tokenize(target.name, true)).join(' ');
  const exact: Company[] = [];
  const related: Company[] = [];

  for (const r of index.records) {
    if (r.company.company_number === target.company_number) continue;
    if (r.exactNameKey === exactKey) exact.push(r.company);
    else if (r.familyKey === famKey) related.push(r.company);
  }

  return { exact, related };
}
