# CIN & LLPIN Checker

A fast, client-side web tool to validate and decode Indian **Corporate Identity Numbers (CIN)** and **Limited Liability Partnership Identification Numbers (LLPIN)** in bulk — built for CAs, lawyers, and business owners.

Built with Next.js (App Router), TypeScript, and Tailwind CSS, configured for static export (`output: "export"`).

## Submission Links

- **Live Application**: [Live View](https://cin-checker-pi.vercel.app)
- **AI Conversations**: [ai-chats/](./ai-chats/)
- **5-Minute Demo Video**: *(Add demo video link here)*

## How this was built

Built with Antigravity (Gemini) as the coding agent, then reviewed and refined file by file. Antigravity keeps conversations in local SQLite blobs with no built-in export, so the commit history is the primary record; a best-effort dump written using the agent is included in [ai-chats/antigravity.md](./ai-chats/antigravity.md) (alongside other AI chats in [ai-chats/](./ai-chats/)).

## Validation Scope & Sources

- **Structural & semantic validation only** (`registryVerified: false`): runs 100% locally in the browser and does **not** confirm live MCA registration or active company status.
- **Format vs. semantic separation**: `DecodedResult` tracks `formatValid` (character structure), `semanticValid` (known MCA codes & statutory rules), `registryVerified` (`false`), `errors`, and `warnings` (e.g., unusual all-zero serials or unmapped NIC divisions). Historical state codes (`OR`, `TG`, `UR`, `UA`, `DD`, `CG`) are shown neutrally as still valid without triggering warnings.
- **Industry reference**: 2-digit divisions follow **NIC-2004** (Ministry of Statistics and Programme Implementation / MCA CIN master convention). Unmapped divisions display `Description unavailable` with a warning rather than guessing.
- **LLPIN semantics**: Listing status is explicitly reported as `Not applicable`, and state / incorporation year as `Not encoded`.

## What It Decodes & Validates

- **21-character CIN** (e.g. `L17110MH1973PLC019786`):
  - Listing status (`L` = Listed, `U` = Unlisted)
  - 5-digit NIC industry code + 2-digit NIC-2004 division label
  - State / Union Territory ROC code (all 36+ MCA jurisdictions, including legacy codes `OR`, `TG`, `UR`, `UA`, `DD`, `CG`)
  - Year of incorporation (`1850`–current year)
  - Company ownership / type (all 12 MCA codes: `PLC`, `PTC`, `OPC`, `GOI`, `SGC`, `NPL`, `FTC`, `FLC`, `ULL`, `ULT`, `GAP`, `GAT`)
  - 6-digit ROC registration number (warns on unusual all-zero `000000`)
  - **MCA domain cross-checks**: rejects listed OPCs (`L...OPC...`) and pre-2014 OPCs
- **LLPIN** (e.g. `AAA-1234`):
  - Validates `AAA-1234` format (warns on unusual `0000` serials, flags missing hyphens with a suggested fix, normalizes Word/PDF en-dashes and em-dashes)
- **Exact multi-issue error reporting**: Every broken segment in a 21-character CIN is reported at once with character positions.
- **Real-world bulk workflows**:
  - Paste one per line, comma/tab-separated lists, or multi-column CSV/Excel exports (`Company Name, CIN, Status`)
  - Drag-and-drop or upload `.txt` / `.csv` files (handles UTF-8 BOM from Tally/Excel and rejects binary files)
  - Filter (`All` / `Valid` / `Invalid`), paginate large lists (50 per page), copy TSV, or export full CSV (with spreadsheet formula-injection neutralization)

## Architecture

```
src/
├── lib/
│   ├── lookups.ts          # Official MCA state codes, company types, NIC-2004 divisions
│   ├── csv.ts              # Quoted delimited-line splitter and RFC-4180 CSV/TSV exporters
│   ├── decoder.ts          # Pure TypeScript CIN/LLPIN/FCRN validator & batch parser
│   ├── sampleData.ts       # Curated valid & invalid sample dataset
│   └── __tests__/
│       └── decoder.test.ts # Vitest unit test suite (21 tests)
├── components/
│   ├── InputBox.tsx        # Textarea card, file upload/drop, sample & clear actions
│   ├── ResultsList.tsx     # Responsive desktop table & mobile stacked cards, filters, pagination, export
│   └── FaqSection.tsx      # Accessible FAQ disclosure section
└── app/
    ├── layout.tsx          # Inter + JetBrains Mono fonts, OpenGraph & Twitter metadata
    ├── icon.svg            # Brand chevron SVG favicon
    ├── not-found.tsx       # Custom 404 page
    ├── globals.css         # Tailwind v4 theme
    └── page.tsx            # Single-page entry point
e2e/
└── cin-checker.spec.ts     # Playwright Desktop + Mobile E2E & WCAG 2.0/2.1 AA axe-core tests
scripts/
└── serve-static.mjs        # Zero-dependency static server for E2E testing against out/
```

## Local Development

```bash
pnpm install
pnpm dev
```

## Verification & Quality Gates

```bash
pnpm audit      # Dependency vulnerability scan (0 vulnerabilities)
pnpm test       # Vitest unit tests (including 5,000-line performance test)
pnpm lint       # ESLint
pnpm build      # Static export to out/
pnpm test:e2e   # Playwright E2E + WCAG AA axe-core suite (Desktop & Mobile) against out/
```

## Deployment & CI Gate

- **`vercel.json`**: Configures static `out/` serving, strict security headers (`HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), and a build-time gate (`pnpm test && pnpm exec tsc --noEmit && pnpm lint && pnpm build`).
- **`.github/workflows/ci.yml`**: Runs `pnpm audit`, Vitest, TypeScript, ESLint, `pnpm build`, and the full Playwright Chromium E2E + axe-core suite on every PR and push to `main`.
