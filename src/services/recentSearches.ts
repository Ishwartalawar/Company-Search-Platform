/**
 * Persistent Recent Searches storage using localStorage.
 * Stores query text, search type, active filters, result count, and timestamp.
 * Prevents duplicate consecutive identical entries.
 */

import type { RecentSearchEntry, SearchType } from '../types/company';

const STORAGE_KEY = 'filesure_recent_searches_v1';
const MAX_ENTRIES = 30;

export function loadRecentSearches(): RecentSearchEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecentSearchEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as RecentSearchEntry).query === 'string' &&
        typeof (item as RecentSearchEntry).timestamp === 'string'
    );
  } catch {
    return [];
  }
}

export function saveRecentSearches(entries: RecentSearchEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
  } catch {
    // Ignore storage quota or privacy-mode errors safely
  }
}

export interface RecordSearchParams {
  query: string;
  searchType: SearchType;
  state: string;
  status: string;
  renamedOnly: boolean;
  twinsOnly: boolean;
  resultCount: number;
}

/**
 * Adds a search record to history if it isn't an exact consecutive duplicate.
 */
export function addRecentSearch(
  existing: RecentSearchEntry[],
  params: RecordSearchParams
): RecentSearchEntry[] {
  const cleanQuery = params.query.trim();
  if (!cleanQuery) return existing;

  const top = existing[0];
  if (
    top &&
    top.query.toLowerCase() === cleanQuery.toLowerCase() &&
    top.searchType === params.searchType &&
    top.state === params.state &&
    top.status === params.status &&
    top.renamedOnly === params.renamedOnly &&
    top.twinsOnly === params.twinsOnly
  ) {
    // Update timestamp & count on consecutive repeat instead of duplicating
    const updated = [
      { ...top, resultCount: params.resultCount, timestamp: new Date().toISOString() },
      ...existing.slice(1),
    ];
    saveRecentSearches(updated);
    return updated;
  }

  const nextEntry: RecentSearchEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    query: cleanQuery,
    searchType: params.searchType,
    state: params.state,
    status: params.status,
    renamedOnly: params.renamedOnly,
    twinsOnly: params.twinsOnly,
    resultCount: params.resultCount,
    timestamp: new Date().toISOString(),
  };

  const next = [nextEntry, ...existing].slice(0, MAX_ENTRIES);
  saveRecentSearches(next);
  return next;
}

export function deleteRecentSearch(existing: RecentSearchEntry[], id: string): RecentSearchEntry[] {
  const next = existing.filter((e) => e.id !== id);
  saveRecentSearches(next);
  return next;
}

export function clearAllRecentSearches(): RecentSearchEntry[] {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return [];
}

export function formatSearchTypeLabel(type: SearchType): string {
  switch (type) {
    case 'name':
      return 'Company Name';
    case 'old_name':
      return 'Previous Name';
    case 'cin':
      return 'Registration No. (Exact)';
    default:
      return 'Smart All';
  }
}
