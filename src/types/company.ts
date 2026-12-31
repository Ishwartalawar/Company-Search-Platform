/**
 * Core TypeScript models matching the exact columns of public/data/companies.csv:
 * company_number, name, old_name, state, incorporated, status, paid_up_capital_inr
 */

export type CompanyStatus = 'Active' | 'Strike Off' | 'Amalgamated' | 'Under Liquidation' | (string & {});

/** Search mode selectable by the user on the Advanced Search page */
export type SearchType = 'all' | 'name' | 'old_name' | 'cin';

export interface Company {
  /** 21-character Indian Corporate Identification Number (CIN) */
  company_number: string;
  /** Current legal registered name */
  name: string;
  /** Previously registered name, empty string if never renamed */
  old_name: string;
  /** Indian state of registration */
  state: string;
  /** Incorporation date in ISO format (YYYY-MM-DD) */
  incorporated: string;
  /** Current MCA-style registration status */
  status: CompanyStatus;
  /** Paid-up capital in Indian Rupees (INR), null if missing/unparseable */
  paid_up_capital_inr: number | null;
}

export interface DecodedCin {
  raw: string;
  listingCode: 'L' | 'U';
  listingStatus: 'Listed' | 'Unlisted';
  nicCode: string;
  stateCode: string;
  stateName: string;
  incorporationYear: number;
  companyTypeCode: string;
  companyTypeLabel: string;
  shortType: string;
  serial: string;
}

export type MatchReason =
  | 'browse'
  | 'cin-exact'
  | 'name-exact'
  | 'name-core'
  | 'name-token'
  | 'name-fuzzy'
  | 'old-name-exact'
  | 'old-name-core'
  | 'old-name-token'
  | 'old-name-fuzzy'
  | 'both';

export type MatchedField = 'none' | 'company_number' | 'name' | 'old_name' | 'both';

export interface SearchResultItem {
  company: Company;
  /** Derived sector word present inside the company name (no invented data) */
  sector: string;
  /** Decoded CIN segments, null if malformed */
  decodedCin: DecodedCin | null;
  /** Relevance score normalized to 0–100 (higher = better) */
  score: number;
  /** Structured explanation for why this company matched */
  matchReason: MatchReason;
  /** Human-readable short badge explaining the match */
  matchLabel: string;
  /** Which field(s) triggered the match */
  matchedField: MatchedField;
  /** Tokens or exact CIN to highlight safely in the UI */
  highlightTerms: string[];
  /** Number of companies sharing this exact registered name across the dataset */
  exactTwinCount: number;
}

export type SortOption =
  | 'relevance'
  | 'name-asc'
  | 'name-desc'
  | 'newest'
  | 'oldest'
  | 'capital-desc'
  | 'capital-asc';

export interface SearchFilters {
  query: string;
  searchType: SearchType;
  state: string; // 'ALL' or specific state name
  status: string; // 'ALL' or specific status
  renamedOnly: boolean;
  twinsOnly: boolean;
  sort: SortOption;
}

export interface SearchExecutionResult {
  results: SearchResultItem[];
  totalMatches: number;
  unfilteredMatches: number;
  hasQuery: boolean;
  effectiveQuery: string;
  searchType: SearchType;
  truncated: boolean;
  maxQueryLength: number;
  isCinQuery: boolean;
  /** True when a strict exact CIN lookup found zero matching records */
  exactCinNotFound: boolean;
  /** Helpful "Did you mean?" company-number suggestions for typos/OCR/partial CINs when exact match fails */
  closeCinMatches: SearchResultItem[];
  noSearchableTerms: boolean;
  usedPartialFallback: boolean;
  hasVisibleDuplicates: boolean;
  suggestions: string[];
  facets: {
    states: Record<string, number>;
    statuses: Record<string, number>;
  };
  elapsedMs: number;
}

export interface TwinGroup {
  name: string;
  count: number;
  states: string[];
  companies: Company[];
}

export interface RecentSearchEntry {
  id: string;
  query: string;
  searchType: SearchType;
  state: string;
  status: string;
  renamedOnly: boolean;
  twinsOnly: boolean;
  resultCount: number;
  timestamp: string; // ISO string
}

export interface AssistantInterpretation {
  originalQuery: string;
  keyword: string;
  state: string; // 'ALL' or matched state
  status: string; // 'ALL' or matched status
  renamedOnly: boolean;
  twinsOnly: boolean;
  searchType: SearchType;
  detectedConditions: Array<{ label: string; value: string }>;
  explanation: string;
  hasStructuredConditions: boolean;
}
