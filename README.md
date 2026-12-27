# CIN & LLPIN Checker

A fast, client-side web tool to validate and decode Indian **Corporate Identity Numbers (CIN)** and **Limited Liability Partnership Identification Numbers (LLPIN)** in bulk.

Built with Next.js (App Router), TypeScript, and Tailwind CSS, configured for static export (`output: 'export'`).

## What it decodes

- **21-character CIN** (e.g. `L17110MH1973PLC019786`):
  - Listing status (`L` = Listed, `U` = Unlisted)
  - 5-digit NIC industry code + 2-digit NIC division label
  - State / Union Territory ROC code (including legacy codes such as `OR`, `TG`, `UR`)
  - Year of incorporation (`1850`–current year)
  - Company ownership / type (`PLC`, `PTC`, `OPC`, `GOI`, `SGC`, `NPL`, `FTC`, `FLC`, `ULL`, `ULT`, `GAP`, `GAT`)
  - 6-digit ROC registration number
- **LLPIN** (e.g. `AAA-1234`):
  - Validated against the MCA `AAA-1234` format (flags missing hyphens and invalid prefix/suffix characters)
- **Exact error reporting**: Every invalid CIN reports all broken segments at once with positions and expected rules.
- **Bulk workflows**: Paste from Excel/CSV, drag-and-drop `.txt`/`.csv` files, load sample data, filter (`All` / `Valid` / `Invalid`), paginate large lists (50 per page or show all), copy TSV, or export full CSV.

## Architecture

```
src/
├── lib/
│   ├── lookups.ts          # Official MCA state codes, company types, NIC divisions
│   ├── decoder.ts          # Pure TypeScript CIN/LLPIN validator, batch parser, CSV/TSV exporter
│   ├── sampleData.ts       # Curated valid & invalid sample dataset
│   └── __tests__/
│       └── decoder.test.ts # Vitest unit test suite
├── components/
│   ├── InputBox.tsx        # Textarea card, file upload/drop, sample & clear actions
│   ├── ResultsList.tsx     # Responsive table/cards, filters, pagination, Copy & CSV export
│   └── FaqSection.tsx      # Accessible FAQ section
└── app/
    ├── layout.tsx          # Fonts (Inter + JetBrains Mono) & metadata
    ├── globals.css         # Tailwind v4 theme
    └── page.tsx            # Single-page entry point
```

## Local Development

```bash
pnpm install
pnpm dev
```

## Tests & Static Build

```bash
pnpm test       # Run Vitest unit tests
pnpm lint       # Run ESLint
pnpm build      # Build static export into out/
```

## Deployment

Because `next.config.ts` sets `output: "export"`, the `out/` directory can be deployed directly to **Vercel**, **Netlify**, **Cloudflare Pages**, or **GitHub Pages** with zero backend configuration.
