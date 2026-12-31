import React, { useMemo, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { ASSISTANT_SUGGESTIONS, interpretNaturalLanguageQuery } from '../services/assistantParser';
import { executeSearch, type CompanySearchIndex } from '../services/searchEngine';
import type { AssistantInterpretation, Company } from '../types/company';
import { CompanyCard } from './CompanyCard';

interface AiAssistantViewProps {
  index: CompanySearchIndex;
  onApplyToSearch: (interpretation: AssistantInterpretation) => void;
  onOpenCompany: (company: Company) => void;
  copiedCin: string | null;
  onCopyCin: (cin: string) => void;
  selectedCins: Set<string>;
  onToggleCompare: (cin: string) => void;
}

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({
  index,
  onApplyToSearch,
  onOpenCompany,
  copiedCin,
  onCopyCin,
  selectedCins,
  onToggleCompare,
}) => {
  const [prompt, setPrompt] = useState('Find active companies in Karnataka with software in their name');
  const [submitted, setSubmitted] = useState('Find active companies in Karnataka with software in their name');

  const interpretation = useMemo(
    () => interpretNaturalLanguageQuery(submitted, index),
    [submitted, index]
  );

  const liveResult = useMemo(() => {
    if (!submitted.trim()) return null;
    return executeSearch(index, {
      query: interpretation.keyword,
      searchType: interpretation.searchType,
      state: interpretation.state,
      status: interpretation.status,
      renamedOnly: interpretation.renamedOnly,
      twinsOnly: interpretation.twinsOnly,
      sort: 'relevance',
    });
  }, [index, interpretation, submitted]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(prompt.trim());
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-ink-900">AI Search Assistant</h1>
              <p className="text-xs text-ink-600">
                Natural-language query understanding over the real 600-company CSV dataset.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800">
            Local Deterministic Engine (No external LLM API)
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='e.g. "Find active companies in Karnataka with software in their name"'
            className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Analyze &amp; Search
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {ASSISTANT_SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setPrompt(s);
                setSubmitted(s);
              }}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-ink-600 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Transparent Interpretation Summary */}
      {submitted && (
        <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
                Detected Query Conditions
              </div>
              <p className="mt-1 text-sm text-ink-900">{interpretation.explanation}</p>
            </div>
            <button
              type="button"
              onClick={() => onApplyToSearch(interpretation)}
              className="rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700"
            >
              Open in Advanced Search &rarr;
            </button>
          </div>

          {interpretation.detectedConditions.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {interpretation.detectedConditions.map((cond) => (
                <span
                  key={`${cond.label}-${cond.value}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs"
                >
                  <span className="font-semibold text-ink-400">{cond.label}:</span>
                  <strong className="text-brand-700">{cond.value}</strong>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Actual Matching Dataset Records */}
      {liveResult && (
        <div className="space-y-3">
          <div className="text-sm font-semibold text-ink-900">
            {liveResult.totalMatches} matching {liveResult.totalMatches === 1 ? 'company' : 'companies'} from dataset
          </div>
          {liveResult.totalMatches === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-sm font-semibold text-ink-900">No companies satisfied all detected conditions.</p>
              <p className="mt-1 text-xs text-ink-600">
                Try removing one condition (for example the state or status), or using a broader keyword.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {liveResult.results.slice(0, 12).map((item) => (
                <CompanyCard
                  key={item.company.company_number}
                  item={item}
                  isSelectedForCompare={selectedCins.has(item.company.company_number)}
                  copiedCin={copiedCin}
                  onCopyCin={onCopyCin}
                  onToggleCompare={onToggleCompare}
                  onOpenDetail={(it) => onOpenCompany(it.company)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
