import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Loader2, RefreshCw } from 'lucide-react';
import { useCompanies } from './hooks/useCompanies';
import { useDebounce } from './hooks/useDebounce';
import { executeSearch, findNearTwins, MAX_QUERY_LENGTH } from './services/searchEngine';
import {
  addRecentSearch,
  clearAllRecentSearches,
  deleteRecentSearch,
  loadRecentSearches,
} from './services/recentSearches';
import { companiesToCsv } from './utils/cin';
import type {
  AssistantInterpretation,
  Company,
  RecentSearchEntry,
  SearchResultItem,
  SearchType,
  SortOption,
} from './types/company';
import { Header, type ActivePage } from './components/Header';
import { HomePage } from './components/HomePage';
import { SearchHero } from './components/SearchHero';
import { FilterBar } from './components/FilterBar';
import { CompanyCard } from './components/CompanyCard';
import { CompanyTable } from './components/CompanyTable';
import { EmptyState } from './components/EmptyState';
import { QuickLookupView } from './components/QuickLookupView';
import { AiAssistantView } from './components/AiAssistantView';
import { RecentSearchesView } from './components/RecentSearchesView';
import { SimilarNamesView } from './components/SimilarNamesView';
import { CompanyDetailDrawer } from './components/CompanyDetailDrawer';
import { CompareModal } from './components/CompareModal';
import { Footer } from './components/Footer';

const EXAMPLE_SEARCHES: Array<{ label: string; tag: string; query: string; searchType: SearchType }> = [
  { label: 'chandka textles', tag: 'typo', query: 'chandka textles', searchType: 'name' },
  { label: 'Everline Foods', tag: 'old name', query: 'Everline Foods', searchType: 'old_name' },
  { label: 'Manthan Logistics', tag: 'duplicates', query: 'Manthan Logistics', searchType: 'all' },
  { label: 'U63241UP2023PTC100000', tag: 'exact CIN', query: 'U63241UP2023PTC100000', searchType: 'cin' },
  { label: 'U63241UP2023PTC100001', tag: 'no match', query: 'U63241UP2023PTC100001', searchType: 'cin' },
];

const PAGE_SIZE = 18;
const MAX_COMPARE = 4;

export function App() {
  const { companies, index, loading, error, warnings, reload } = useCompanies();

  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [rawQuery, setRawQuery] = useState('');
  const [searchType, setSearchType] = useState<SearchType>('all');
  const debouncedQuery = useDebounce(rawQuery, 150);

  const [selectedState, setSelectedState] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [renamedOnly, setRenamedOnly] = useState(false);
  const [twinsOnly, setTwinsOnly] = useState(false);
  const [sort, setSort] = useState<SortOption>('relevance');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [page, setPage] = useState(1);

  const [recentSearches, setRecentSearches] = useState<RecentSearchEntry[]>(() => loadRecentSearches());
  const [compareSet, setCompareSet] = useState<Set<string>>(new Set());
  const [compareOpen, setCompareOpen] = useState(false);
  const [detailCompany, setDetailCompany] = useState<Company | null>(null);
  const [copiedCin, setCopiedCin] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2200);
  }, []);

  const searchResult = useMemo(() => {
    if (!index) return null;
    return executeSearch(index, {
      query: debouncedQuery,
      searchType,
      state: selectedState,
      status: selectedStatus,
      renamedOnly,
      twinsOnly,
      sort,
    });
  }, [index, debouncedQuery, searchType, selectedState, selectedStatus, renamedOnly, twinsOnly, sort]);

  // Persist both successful and unsuccessful user queries after debounce settles
  useEffect(() => {
    if (activePage !== 'search' || !searchResult || !searchResult.hasQuery) return;
    const timer = window.setTimeout(() => {
      setRecentSearches((prev) =>
        addRecentSearch(prev, {
          query: searchResult.effectiveQuery,
          searchType,
          state: selectedState,
          status: selectedStatus,
          renamedOnly,
          twinsOnly,
          resultCount: searchResult.totalMatches,
        })
      );
    }, 600);
    return () => window.clearTimeout(timer);
  }, [activePage, searchResult, searchType, selectedState, selectedStatus, renamedOnly, twinsOnly]);

  const byCin = useMemo(() => {
    const map = new Map<string, Company>();
    for (const c of companies) map.set(c.company_number, c);
    return map;
  }, [companies]);

  const detailTwins = useMemo(() => {
    if (!index || !detailCompany) return { exact: [], related: [] };
    return findNearTwins(index, detailCompany);
  }, [index, detailCompany]);

  const compareCompanies = useMemo(
    () => [...compareSet].map((cin) => byCin.get(cin)).filter((c): c is Company => Boolean(c)),
    [compareSet, byCin]
  );

  const hasActiveFilters =
    selectedState !== 'ALL' || selectedStatus !== 'ALL' || renamedOnly || twinsOnly;

  const handleCopyCin = useCallback(
    async (cin: string) => {
      try {
        await navigator.clipboard.writeText(cin);
        setCopiedCin(cin);
        showToast(`Copied ${cin}`);
        window.setTimeout(() => setCopiedCin((prev) => (prev === cin ? null : prev)), 1400);
      } catch {
        showToast('Could not copy automatically');
      }
    },
    [showToast]
  );

  const handleToggleCompare = useCallback(
    (cin: string) => {
      setCompareSet((prev) => {
        const next = new Set(prev);
        if (next.has(cin)) {
          next.delete(cin);
        } else {
          if (next.size >= MAX_COMPARE) {
            showToast(`Compare up to ${MAX_COMPARE} companies at once`);
            return prev;
          }
          next.add(cin);
        }
        return next;
      });
    },
    [showToast]
  );

  const handleCompareGroup = useCallback((cins: string[]) => {
    setCompareSet(new Set(cins.slice(0, MAX_COMPARE)));
    setCompareOpen(true);
  }, []);

  const handleClearFilters = useCallback(() => {
    setSelectedState('ALL');
    setSelectedStatus('ALL');
    setRenamedOnly(false);
    setTwinsOnly(false);
    setPage(1);
  }, []);

  const handleStartNewSearch = useCallback(() => {
    setDetailCompany(null);
    setRawQuery('');
    setSearchType('all');
    setSelectedState('ALL');
    setSelectedStatus('ALL');
    setRenamedOnly(false);
    setTwinsOnly(false);
    setSort('relevance');
    setPage(1);
    setActivePage('search');
  }, []);

  const handleStartSearchFromHome = useCallback(
    (params: { query?: string; searchType?: SearchType; state?: string; status?: string }) => {
      setRawQuery(params.query ?? '');
      setSearchType(params.searchType ?? 'all');
      setSelectedState(params.state ?? 'ALL');
      setSelectedStatus(params.status ?? 'ALL');
      setRenamedOnly(false);
      setTwinsOnly(false);
      setSort('relevance');
      setPage(1);
      setActivePage('search');
    },
    []
  );

  const handleRepeatRecent = useCallback((entry: RecentSearchEntry) => {
    setRawQuery(entry.query);
    setSearchType(entry.searchType);
    setSelectedState(entry.state);
    setSelectedStatus(entry.status);
    setRenamedOnly(entry.renamedOnly);
    setTwinsOnly(entry.twinsOnly);
    setSort('relevance');
    setPage(1);
    setActivePage('search');
  }, []);

  const handleApplyAssistant = useCallback((interp: AssistantInterpretation) => {
    setRawQuery(interp.keyword);
    setSearchType(interp.searchType);
    setSelectedState(interp.state);
    setSelectedStatus(interp.status);
    setRenamedOnly(interp.renamedOnly);
    setTwinsOnly(interp.twinsOnly);
    setSort('relevance');
    setPage(1);
    setActivePage('search');
  }, []);

  const handleRecordQuickLookup = useCallback(
    (query: string, mode: 'cin' | 'name', resultCount: number) => {
      setRecentSearches((prev) =>
        addRecentSearch(prev, {
          query,
          searchType: mode,
          state: 'ALL',
          status: 'ALL',
          renamedOnly: false,
          twinsOnly: false,
          resultCount,
        })
      );
    },
    []
  );

  const handleExportCsv = useCallback(() => {
    if (!searchResult || searchResult.results.length === 0) return;
    const csv = companiesToCsv(searchResult.results.map((r) => r.company));
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'filesure-search-results.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Exported ${searchResult.results.length} rows`);
  }, [searchResult, showToast]);

  const handleOpenDetail = useCallback((item: SearchResultItem) => {
    setDetailCompany(item.company);
  }, []);

  const totalPages = searchResult ? Math.max(1, Math.ceil(searchResult.totalMatches / PAGE_SIZE)) : 1;
  const currentPage = Math.min(page, totalPages);
  const pageItems = searchResult
    ? searchResult.results.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
    : [];

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F6FB]">
      <Header
        activePage={activePage}
        onNavigate={setActivePage}
        totalCount={companies.length}
        recentCount={recentSearches.length}
        twinGroupCount={index?.twinGroups.length ?? 0}
        onResetHome={() => setActivePage('home')}
      />

      {activePage === 'search' && (
        <SearchHero
          query={rawQuery}
          searchType={searchType}
          onQueryChange={(val) => {
            setRawQuery(val);
            setPage(1);
          }}
          onSearchTypeChange={(t) => {
            setSearchType(t);
            setPage(1);
          }}
          onClearQuery={() => {
            setRawQuery('');
            setPage(1);
          }}
          examples={EXAMPLE_SEARCHES}
          totalCount={companies.length}
          disabled={loading || Boolean(error)}
        />
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {loading && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
            <p className="mt-3 text-sm font-semibold text-ink-900">Loading FileSure company dataset…</p>
            <p className="mt-1 text-xs text-ink-400">Parsing public/data/companies.csv with PapaParse</p>
          </div>
        )}

        {!loading && error && (
          <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
            <AlertTriangle className="mx-auto h-9 w-9 text-red-600" />
            <h2 className="mt-3 text-lg font-bold text-red-900">Unable to load company dataset</h2>
            <p className="mt-1.5 text-sm text-red-800">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              <RefreshCw className="h-4 w-4" />
              Retry loading CSV
            </button>
          </div>
        )}

        {!loading && !error && index && searchResult && (
          <>
            {warnings.length > 0 && (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                <strong>Dataset notice:</strong> {warnings[0]}
              </div>
            )}

            {activePage === 'home' && (
              <HomePage
                companies={companies}
                states={index.states}
                statuses={index.statuses}
                recentSearches={recentSearches}
                onStartSearch={handleStartSearchFromHome}
                onRepeatRecent={handleRepeatRecent}
                onNavigate={setActivePage}
              />
            )}

            {activePage === 'search' && (
              <div className="space-y-4">
                <FilterBar
                  states={index.states}
                  statuses={index.statuses}
                  stateCounts={searchResult.facets.states}
                  statusCounts={searchResult.facets.statuses}
                  selectedState={selectedState}
                  selectedStatus={selectedStatus}
                  renamedOnly={renamedOnly}
                  twinsOnly={twinsOnly}
                  sort={sort}
                  viewMode={viewMode}
                  hasActiveFilters={hasActiveFilters}
                  resultCount={searchResult.totalMatches}
                  hasQuery={searchResult.hasQuery}
                  elapsedMs={searchResult.elapsedMs}
                  onStateChange={(st) => {
                    setSelectedState(st);
                    setPage(1);
                  }}
                  onStatusChange={(st) => {
                    setSelectedStatus(st);
                    setPage(1);
                  }}
                  onRenamedOnlyChange={(v) => {
                    setRenamedOnly(v);
                    setPage(1);
                  }}
                  onTwinsOnlyChange={(v) => {
                    setTwinsOnly(v);
                    setPage(1);
                  }}
                  onSortChange={(s) => {
                    setSort(s);
                    setPage(1);
                  }}
                  onViewModeChange={setViewMode}
                  onClearFilters={handleClearFilters}
                  onExportCsv={handleExportCsv}
                />

                {searchResult.truncated && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                    Your query is very long — matching against the first <strong>{MAX_QUERY_LENGTH} characters</strong>.
                  </div>
                )}

                {searchResult.usedPartialFallback && searchResult.totalMatches > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                    No exact word match found — showing closest fuzzy matches from Fuse.js.
                  </div>
                )}

                {searchResult.hasVisibleDuplicates && searchResult.hasQuery && searchResult.totalMatches > 1 && (
                  <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-xs text-brand-800">
                    Multiple companies share the exact same name — compare <strong>State</strong>,{' '}
                    <strong>Incorporated Date</strong>, <strong>Paid-up Capital</strong>, and <strong>CIN</strong>.
                  </div>
                )}

                {searchResult.totalMatches === 0 ? (
                  <EmptyState
                    result={searchResult}
                    hasActiveFilters={hasActiveFilters}
                    onApplyQuery={(q) => {
                      setRawQuery(q);
                      setSearchType('all');
                      setPage(1);
                    }}
                    onClearFilters={handleClearFilters}
                    onResetAll={handleStartNewSearch}
                  />
                ) : (
                  <>
                    {viewMode === 'cards' ? (
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        {pageItems.map((item) => (
                          <CompanyCard
                            key={item.company.company_number}
                            item={item}
                            isSelectedForCompare={compareSet.has(item.company.company_number)}
                            copiedCin={copiedCin}
                            onCopyCin={handleCopyCin}
                            onToggleCompare={handleToggleCompare}
                            onOpenDetail={handleOpenDetail}
                          />
                        ))}
                      </div>
                    ) : (
                      <CompanyTable
                        items={pageItems}
                        selectedCins={compareSet}
                        copiedCin={copiedCin}
                        onCopyCin={handleCopyCin}
                        onToggleCompare={handleToggleCompare}
                        onOpenDetail={handleOpenDetail}
                      />
                    )}

                    {totalPages > 1 && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-ink-600">
                        <span>
                          Showing <strong>{(currentPage - 1) * PAGE_SIZE + 1}</strong>–
                          <strong>{Math.min(currentPage * PAGE_SIZE, searchResult.totalMatches)}</strong> of{' '}
                          <strong>{searchResult.totalMatches}</strong>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={currentPage <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold hover:bg-slate-50 disabled:opacity-40"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                            Prev
                          </button>
                          <span className="font-semibold text-ink-900">
                            Page {currentPage} / {totalPages}
                          </span>
                          <button
                            type="button"
                            disabled={currentPage >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold hover:bg-slate-50 disabled:opacity-40"
                          >
                            Next
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {activePage === 'lookup' && (
              <QuickLookupView
                index={index}
                onOpenCompany={(c) => setDetailCompany(c)}
                onRecordLookup={handleRecordQuickLookup}
              />
            )}

            {activePage === 'assistant' && (
              <AiAssistantView
                index={index}
                onApplyToSearch={handleApplyAssistant}
                onOpenCompany={(c) => setDetailCompany(c)}
                copiedCin={copiedCin}
                onCopyCin={handleCopyCin}
                selectedCins={compareSet}
                onToggleCompare={handleToggleCompare}
              />
            )}

            {activePage === 'recent' && (
              <RecentSearchesView
                entries={recentSearches}
                onRepeat={handleRepeatRecent}
                onDeleteOne={(id) => setRecentSearches((prev) => deleteRecentSearch(prev, id))}
                onClearAll={() => {
                  setRecentSearches(clearAllRecentSearches());
                  showToast('Search history cleared');
                }}
              />
            )}

            {activePage === 'twins' && (
              <SimilarNamesView
                groups={index.twinGroups}
                onCompareGroup={handleCompareGroup}
                onOpenCompany={(c) => setDetailCompany(c)}
              />
            )}
          </>
        )}
      </main>

      {compareSet.size > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-brand-700/30 bg-[#1A142D] text-white shadow-2xl">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5 text-sm">
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-600 px-2 text-xs font-bold">
                {compareSet.size}
              </span>
              <span>
                {compareSet.size === 1
                  ? 'Select 1 more company to compare side by side'
                  : `${compareSet.size} of ${MAX_COMPARE} companies selected to compare`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCompareSet(new Set())}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={compareSet.size < 2}
                onClick={() => setCompareOpen(true)}
                className="rounded-lg bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-500 disabled:opacity-40"
              >
                Compare side by side
              </button>
            </div>
          </div>
        </div>
      )}

      <CompanyDetailDrawer
        company={detailCompany}
        twins={detailTwins}
        isSelectedForCompare={detailCompany ? compareSet.has(detailCompany.company_number) : false}
        copiedCin={copiedCin}
        onClose={() => setDetailCompany(null)}
        onStartNewSearch={handleStartNewSearch}
        onCopyCin={handleCopyCin}
        onToggleCompare={handleToggleCompare}
        onOpenCompany={(c) => setDetailCompany(c)}
        onCompareGroup={handleCompareGroup}
      />

      <CompareModal
        companies={compareCompanies}
        isOpen={compareOpen}
        onClose={() => setCompareOpen(false)}
        onRemove={(cin) => {
          setCompareSet((prev) => {
            const next = new Set(prev);
            next.delete(cin);
            if (next.size < 2) setCompareOpen(false);
            return next;
          });
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink-900 px-4 py-2 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      <Footer />
    </div>
  );
}

export default App;
