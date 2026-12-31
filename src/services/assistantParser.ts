/**
 * Deterministic Local AI Search Assistant (NO external LLM API required, zero secrets).
 * Transparently parses common natural-language query patterns against the actual CSV
 * states, statuses, and keywords, and explains every detected condition.
 */

import type { AssistantInterpretation } from '../types/company';
import type { CompanySearchIndex } from './searchEngine';

export const ASSISTANT_SUGGESTIONS = [
  'Find active companies in Karnataka with software in their name',
  'Show strike off textiles companies in Maharashtra',
  'List amalgamated companies in Gujarat',
  'Find renamed companies in West Bengal',
  'Show active logistics companies with duplicate names',
  'Find under liquidation companies in Rajasthan',
];

export function interpretNaturalLanguageQuery(
  rawQuery: string,
  index: CompanySearchIndex
): AssistantInterpretation {
  const original = rawQuery.trim();
  const detectedConditions: Array<{ label: string; value: string }> = [];

  if (!original) {
    return {
      originalQuery: '',
      keyword: '',
      state: 'ALL',
      status: 'ALL',
      renamedOnly: false,
      twinsOnly: false,
      searchType: 'all',
      detectedConditions: [],
      explanation: 'Enter a plain-English request describing the status, state, or keyword you want to find.',
      hasStructuredConditions: false,
    };
  }

  let working = original;
  let state = 'ALL';
  let status = 'ALL';
  let renamedOnly = false;
  let twinsOnly = false;
  let searchType: AssistantInterpretation['searchType'] = 'all';

  // 1. Detect company status strictly from statuses present in the actual dataset
  const statusPatterns: Array<[string, RegExp]> = [
    ['Active', /\bactive\b/i],
    ['Strike Off', /\bstri?ke[\s-]?off\b|\bstruck[\s-]?off\b/i],
    ['Amalgamated', /\bamalgamated\b|\bmerged\b/i],
    ['Under Liquidation', /\bunder\s+liquidation\b|\bliquidation\b|\bliquidated\b/i],
  ];
  for (const [candidate, re] of statusPatterns) {
    if (index.statuses.includes(candidate) && re.test(working)) {
      status = candidate;
      detectedConditions.push({ label: 'Status', value: candidate });
      working = working.replace(new RegExp(re.source, 'gi'), ' ');
      break;
    }
  }

  // 2. Detect state strictly from states present in the actual dataset (longest name first)
  const statesByLen = [...index.states].sort((a, b) => b.length - a.length);
  for (const st of statesByLen) {
    const escaped = st.replace(/\s+/g, '\\s+');
    const re = new RegExp(`\\b(?:in|from|registered\\s+in)?\\s*${escaped}\\b`, 'i');
    if (re.test(working)) {
      state = st;
      detectedConditions.push({ label: 'State', value: st });
      working = working.replace(new RegExp(re.source, 'gi'), ' ');
      break;
    }
  }

  // 3. Detect previous-name / renamed intent
  if (/\b(renamed|previous\s+name|old\s+name|formerly|changed\s+name)\b/i.test(working)) {
    renamedOnly = true;
    searchType = /\b(formerly|previous\s+name|old\s+name)\b/i.test(working) ? 'old_name' : 'all';
    detectedConditions.push({ label: 'History', value: 'Has previous name' });
    working = working.replace(/\b(renamed|previous\s+name|old\s+name|formerly|changed\s+name)\b/gi, ' ');
  }

  // 4. Detect duplicate / similar name intent
  if (/\b(duplicate\s+names?|exact\s+duplicates?|near[\s-]?twins?|same\s+name)\b/i.test(working)) {
    twinsOnly = true;
    detectedConditions.push({ label: 'Disambiguation', value: 'Exact duplicate names only' });
    working = working.replace(/\b(duplicate\s+names?|exact\s+duplicates?|near[\s-]?twins?|same\s+name)\b/gi, ' ');
  }

  // 5. Extract remaining meaningful keyword(s)
  const cleanedKeyword = working
    .replace(
      /\b(find|show|list|search|get|give|me|all|the|companies|company|firms?|entities|businesses?|records?|registered|incorporated|with|having|containing|word|named|name|called|their|in|from|of|and|that|are|were|is|has|have|a|an|for|under)\b/gi,
      ' '
    )
    .replace(/["""'`.,;:!?()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleanedKeyword) {
    detectedConditions.unshift({ label: 'Keyword', value: cleanedKeyword });
  }

  const hasStructuredConditions = state !== 'ALL' || status !== 'ALL' || renamedOnly || twinsOnly;

  const summaryParts: string[] = [];
  if (cleanedKeyword) summaryParts.push(`matching keyword "${cleanedKeyword}"`);
  if (status !== 'ALL') summaryParts.push(`status "${status}"`);
  if (state !== 'ALL') summaryParts.push(`registered in "${state}"`);
  if (renamedOnly) summaryParts.push('having a recorded previous name');
  if (twinsOnly) summaryParts.push('sharing an exact duplicate name');

  const explanation =
    summaryParts.length > 0
      ? `Applied local rules to find companies ${summaryParts.join(', ')}.`
      : 'No structured filter words were detected — running a standard intelligent search.';

  return {
    originalQuery: original,
    keyword: cleanedKeyword,
    state,
    status,
    renamedOnly,
    twinsOnly,
    searchType,
    detectedConditions,
    explanation,
    hasStructuredConditions,
  };
}
