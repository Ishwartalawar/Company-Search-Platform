# FileSure – Intelligent Company Search & Business Intelligence Platform

A production-quality Indian company search and business intelligence web application built with **React 19**, **Vite 6**, **TypeScript**, **Tailwind CSS v4**, **Fuse.js**, **PapaParse**, and **Lucide React** over the original 600-company dataset (`public/data/companies.csv`).

## Application Sections

1. **Home Page** — FileSure branding, main intelligent search bar with search-type selector, popular examples, recent searches summary, quick filter shortcuts, and live statistics computed directly from the 600-company CSV.
2. **Advanced Company Search** — Search type selector (`Smart All`, `Company Name`, `Previous Name`, `Registration No. (Exact)`), dynamic `State` & `Status` dropdowns populated strictly from the CSV, `Has old name` & `Exact duplicate names` toggles, `Clear Filters`, sort options, **Cards / Table** views, side-by-side **Compare** modal, and **Export CSV**.
3. **Quick Lookup** — Fast exact company identification supporting strict exact registration number (CIN) matching and exact-first company name lookup.
4. **AI Search Assistant** — Local deterministic natural-language query parser (no external LLM API or secret keys required). Interprets plain-English requests such as *"Find active companies in Karnataka with software in their name"*, displays detected conditions transparently, and applies them to the actual dataset.
5. **Recent Searches** — Persisted in `localStorage` across page refreshes. Records both successful and unsuccessful queries, search type, filters, result count, and timestamp. Supports repeat search, delete individual item, and clear history (with consecutive-duplicate prevention).
6. **Similar Names Explorer & Company Detail View** — Groups all 132 exact duplicate company-name groups for quick comparison, plus a slide-over dossier showing every CSV field, 6-part decoded CIN breakdown, **Back to search**, **Copy Registration No.**, and **Start new search**.

## Strict Exact Registration Number Logic

When a user selects **Registration No. (Exact)** OR enters a registration-number-like string in **Smart All** mode:

- Safe normalization applies **only** `trim()` and `toUpperCase()` (never strips meaningful characters or leading zeros).
- Looks up the exact key in an `O(1)` `Map<string, IndexedCompany>`.
- **No fuzzy matching, no partial matching, no OCR-confusable folding, and no company-name fallback.**
- If no record matches exactly, displays:
  > *"No company found with this exact registration number."*

## Hybrid Name Search Ranking

1. Exact current company name (`100`)
2. Exact previous company name (`96`)
3. Strong partial / core / reordered current company name (`80–94`)
4. Strong partial / core / reordered previous company name (`76–90`)
5. Relevant fuzzy match via Damerau–Levenshtein & Fuse.js fallback (`30–75`, threshold `0.34`)

## Run, Test & Build

```bash
npm install
npm run dev          # Start Vite dev server at http://localhost:5173
npm run test         # Run all 17 Vitest verification tests
npm run typecheck    # Strict TypeScript check
npm run build        # Production build to dist/
npm run preview      # Preview production build
```

## Deployment (Vercel / Netlify)

`vite.config.ts` sets `base: './'` so static assets and `public/data/companies.csv` work cleanly after deployment.

- **Vercel**: Import GitHub repo → Framework **Vite** → Build `npm run build` → Output `dist`.
- **Netlify**: Import GitHub repo → Build `npm run build` → Publish dir `dist`.

## Limitations

- Uses the static 600-company fictional CSV (no backend database or live MCA filings).
- The AI Search Assistant runs deterministically in the browser with no external LLM API.
- Sector tags shown in the dossier are derived strictly from sector keywords inside each company's registered name.
