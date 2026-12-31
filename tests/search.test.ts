import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CsvLoadError, parseCompaniesCsv } from '../src/services/csvLoader';
import {
  buildSearchIndex,
  executeSearch,
  isRegistrationNumberQuery,
  quickLookupCompany,
} from '../src/services/searchEngine';
import { interpretNaturalLanguageQuery } from '../src/services/assistantParser';
import { addRecentSearch, clearAllRecentSearches, deleteRecentSearch } from '../src/services/recentSearches';
import type { RecentSearchEntry, SearchFilters } from '../src/types/company';

const csvPath = resolve(process.cwd(), 'public', 'data', 'companies.csv');
const csvText = readFileSync(csvPath, 'utf8');
const parsed = parseCompaniesCsv(csvText);
const index = buildSearchIndex(parsed.companies);

const base = (overrides: Partial<SearchFilters> = {}): SearchFilters => ({
  query: '',
  searchType: 'all',
  state: 'ALL',
  status: 'ALL',
  renamedOnly: false,
  twinsOnly: false,
  sort: 'relevance',
  ...overrides,
});

describe('FileSure 17 Required Verification Tests', () => {
  it('TEST 1: Exact company name search ranks #1', () => {
    const res = executeSearch(index, base({ query: 'Bluepeak Software India Private Limited', searchType: 'name' }));
    expect(res.totalMatches).toBeGreaterThanOrEqual(1);
    expect(res.results[0].company.name).toBe('Bluepeak Software India Private Limited');
    expect(res.results[0].matchReason).toBe('name-exact');
    expect(res.results[0].score).toBe(100);
  });

  it('TEST 2: Partial company name search', () => {
    const res = executeSearch(index, base({ query: 'Bluepeak Software', searchType: 'name' }));
    expect(res.totalMatches).toBe(4);
    expect(res.results.every((r) => r.company.name.toLowerCase().includes('bluepeak software'))).toBe(true);
  });

  it('TEST 3: Misspelled company name search', () => {
    const res = executeSearch(index, base({ query: 'chandka textles', searchType: 'name' }));
    expect(res.totalMatches).toBeGreaterThan(0);
    expect(res.results[0].company.name.toLowerCase()).toContain('chandika textiles');

    const res2 = executeSearch(index, base({ query: 'harborly electricals', searchType: 'all' }));
    expect(res2.results[0].company.name.toLowerCase()).toContain('harbourly electricals');
  });

  it('TEST 4: Previous company name search', () => {
    const res = executeSearch(index, base({ query: 'Everline Foods Pvt Ltd', searchType: 'old_name' }));
    expect(res.totalMatches).toBe(1);
    expect(res.results[0].company.company_number).toBe('U91543WB1991PTC100411');
    expect(res.results[0].company.name).toBe('Quillon Agro India Private Limited');
    expect(res.results[0].matchedField).toBe('old_name');
    expect(res.results[0].matchLabel).toContain('Previous Name');
  });

  it('TEST 5: Exact registration number search (with harmless case & whitespace normalization)', () => {
    const exact = executeSearch(index, base({ query: '  u63241up2023ptc100000  ', searchType: 'cin' }));
    expect(exact.totalMatches).toBe(1);
    expect(exact.results[0].company.company_number).toBe('U63241UP2023PTC100000');
    expect(exact.results[0].matchReason).toBe('cin-exact');
    expect(exact.exactCinNotFound).toBe(false);

    // Auto-detect in 'all' mode also performs strict exact CIN match
    const autoExact = executeSearch(index, base({ query: 'U91543WB1991PTC100411', searchType: 'all' }));
    expect(autoExact.totalMatches).toBe(1);
    expect(autoExact.isCinQuery).toBe(true);
  });

  it('TEST 6: Similar / partial / OCR-typo registration number MUST return NO MATCH', () => {
    expect(isRegistrationNumberQuery('U63241UP2023PTC100001')).toBe(true);
    expect(isRegistrationNumberQuery('100411')).toBe(true);

    // Off by 1 digit -> ZERO matches
    const offByOne = executeSearch(index, base({ query: 'U63241UP2023PTC100001', searchType: 'cin' }));
    expect(offByOne.totalMatches).toBe(0);
    expect(offByOne.exactCinNotFound).toBe(true);

    // Off by 1 digit in 'all' mode -> ZERO matches (no fuzzy or name fallback!)
    const autoOffByOne = executeSearch(index, base({ query: 'U63241UP2023PTC100001', searchType: 'all' }));
    expect(autoOffByOne.totalMatches).toBe(0);
    expect(autoOffByOne.exactCinNotFound).toBe(true);

    // Partial serial number -> ZERO matches (strict exact only!)
    const partialSerial = executeSearch(index, base({ query: '100411', searchType: 'all' }));
    expect(partialSerial.totalMatches).toBe(0);
    expect(partialSerial.exactCinNotFound).toBe(true);

    // OCR confusable O instead of 0 -> ZERO matches
    const ocrTypo = executeSearch(index, base({ query: 'U63241UP2O23PTC1OOOOO', searchType: 'cin' }));
    expect(ocrTypo.totalMatches).toBe(0);
    expect(ocrTypo.exactCinNotFound).toBe(true);

    // Prefix substring -> ZERO exact matches
    const prefix = executeSearch(index, base({ query: 'U63241UP2023', searchType: 'cin' }));
    expect(prefix.totalMatches).toBe(0);
    expect(prefix.exactCinNotFound).toBe(true);

    // Close company-number suggestions still help recover spelling/OCR/partial CIN mistakes
    expect(offByOne.closeCinMatches.some((m) => m.company.company_number === 'U63241UP2023PTC100000')).toBe(true);
    expect(partialSerial.closeCinMatches.some((m) => m.company.company_number === 'U91543WB1991PTC100411')).toBe(true);
    expect(ocrTypo.closeCinMatches.some((m) => m.company.company_number === 'U63241UP2023PTC100000')).toBe(true);
    expect(prefix.closeCinMatches.some((m) => m.company.company_number === 'U63241UP2023PTC100000')).toBe(true);
  });

  it('TEST 7: State filtering', () => {
    const res = executeSearch(index, base({ state: 'Karnataka' }));
    expect(res.totalMatches).toBe(62);
    expect(res.results.every((r) => r.company.state === 'Karnataka')).toBe(true);
  });

  it('TEST 8: Company status filtering', () => {
    const res = executeSearch(index, base({ status: 'Active' }));
    expect(res.totalMatches).toBe(339);
    expect(res.results.every((r) => r.company.status === 'Active')).toBe(true);
  });

  it('TEST 9: Search + state filtering', () => {
    const res = executeSearch(index, base({ query: 'Chandika Textiles', state: 'Maharashtra' }));
    expect(res.totalMatches).toBe(1);
    expect(res.results[0].company.state).toBe('Maharashtra');
  });

  it('TEST 10: Search + status filtering', () => {
    const res = executeSearch(index, base({ query: 'Chandika Textiles', status: 'Strike Off' }));
    expect(res.totalMatches).toBe(1);
    expect(res.results[0].company.status).toBe('Strike Off');
  });

  it('TEST 11: Search + state + status filtering (all 3 conditions together)', () => {
    const res = executeSearch(
      index,
      base({ query: 'Chandika Textiles', state: 'Maharashtra', status: 'Active' })
    );
    expect(res.totalMatches).toBe(1);
    expect(res.results[0].company.company_number).toBe('U39395MH1999PTC101781');
  });

  it('TEST 12 & 13: Recent search history management & deduplication', () => {
    let entries: RecentSearchEntry[] = [];
    entries = addRecentSearch(entries, {
      query: 'Bluepeak Software',
      searchType: 'name',
      state: 'ALL',
      status: 'Active',
      renamedOnly: false,
      twinsOnly: false,
      resultCount: 2,
    });
    expect(entries).toHaveLength(1);

    // Consecutive duplicate should not create a second entry
    entries = addRecentSearch(entries, {
      query: 'Bluepeak Software',
      searchType: 'name',
      state: 'ALL',
      status: 'Active',
      renamedOnly: false,
      twinsOnly: false,
      resultCount: 2,
    });
    expect(entries).toHaveLength(1);

    // Different search adds cleanly
    entries = addRecentSearch(entries, {
      query: 'U63241UP2023PTC100001',
      searchType: 'cin',
      state: 'ALL',
      status: 'ALL',
      renamedOnly: false,
      twinsOnly: false,
      resultCount: 0,
    });
    expect(entries).toHaveLength(2);

    // Delete single entry
    entries = deleteRecentSearch(entries, entries[0].id);
    expect(entries).toHaveLength(1);
    expect(entries[0].query).toBe('Bluepeak Software');

    // Clear all
    entries = clearAllRecentSearches();
    expect(entries).toHaveLength(0);
  });

  it('TEST 14: Quick Lookup using strict exact registration number', () => {
    const ok = quickLookupCompany(index, 'U63241UP2023PTC100000', 'cin');
    expect(ok.exactCinNotFound).toBe(false);
    expect(ok.matches).toHaveLength(1);

    const miss = quickLookupCompany(index, 'U63241UP2023PTC100001', 'cin');
    expect(miss.exactCinNotFound).toBe(true);
    expect(miss.matches).toHaveLength(0);
  });

  it('TEST 15: Natural-language AI Search Assistant local parser', () => {
    const interp = interpretNaturalLanguageQuery(
      'Find active companies in Karnataka with software in their name',
      index
    );
    expect(interp.status).toBe('Active');
    expect(interp.state).toBe('Karnataka');
    expect(interp.keyword.toLowerCase()).toContain('software');

    const res = executeSearch(
      index,
      base({
        query: interp.keyword,
        state: interp.state,
        status: interp.status,
      })
    );
    expect(res.totalMatches).toBeGreaterThanOrEqual(1);
    expect(res.results.every((r) => r.company.state === 'Karnataka' && r.company.status === 'Active')).toBe(true);
  });

  it('TEST 16: No-results handling & suggestions', () => {
    const res = executeSearch(index, base({ query: 'zxqwvbnmkjhgfds' }));
    expect(res.totalMatches).toBe(0);
    expect(res.exactCinNotFound).toBe(false);

    const symbols = executeSearch(index, base({ query: '!!! ???' }));
    expect(symbols.noSearchableTerms).toBe(true);
  });

  it('TEST 17: CSV loading errors (empty & missing columns)', () => {
    expect(parsed.companies).toHaveLength(600);
    expect(() => parseCompaniesCsv('')).toThrow(CsvLoadError);
    expect(() => parseCompaniesCsv('id,title\n1,Test')).toThrow(/missing required column/i);
  });
});
