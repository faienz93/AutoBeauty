# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Approach

- Keep solutions simple and direct.
- Run the tests before declaring done; fix failures before moving on.
- User instructions always override this file.

Whenever working with any third-party library or something similar, you MUST look up the official documentation to ensure that you're working with up-to-date information. Use the DocsExplorer subagent for efficient documentation lookup.
If necessary check other similar Project to [DeepWiki](https://deepwiki.com/)

## Contribution rules

- Cut work branches from `master` and bring them back through a pull request.
- Never create or push a version tag (such as `1.4`) unless asked: it sends a build to Play internal testing.
- Write code comments and tests in English. Text the user reads in the app stays in Italian.
- Start commit subjects with a type: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `style:`, `ci:` or `chore:`.

## Project principles

Read `docs/PRODUCT.md` before proposing or adding a feature, `docs/DESIGN.md` before changing anything visible, and `docs/SECURITY.md` before touching stored data, CSV import/export, the cloud backup, login or network calls.

## Project Overview

AutoBeauty is a mobile-first (Ionic React + Capacitor) vehicle maintenance tracker. It runs on web, Android, and iOS and works fully offline using PouchDB on IndexedDB, on phones too: the SQLite adapter is registered but never selected.

## Environment Setup

Create a `.env` file in the project root before running:

```env
VITE_ENV_NAME=TEST
VITE_TEST_CAR_TABLE=car
VITE_TEST_KM_TABLE=km
```

These name the databases on users' phones: another value opens an empty database, and saved data seems lost. A build stops if one is missing.

Requires Node.js >= 22.13.1.

## Commands

```bash
npm run dev           # Start Vite dev server at localhost:5173
npm run build         # lint → tsc → vite build
npm run lint          # ESLint
npm run lint:fix      # ESLint with auto-fix
npm run format        # Prettier format
npm run format:check  # Prettier check only (CI runs it)

npm test              # Run all tests (Vitest)
npm run test:coverage # Coverage report
npm run test:ui       # Vitest UI dashboard
npx vitest test/business.test.ts          # Run single test file
npx vitest --grep "getMaintenanceKey"     # Run tests matching name
```

## Architecture

```
src/
├── App.tsx                  # Root: IonTabs, 6 tabs
├── pages/                   # Route-level components
├── components/              # Stateful/form components (use services/hooks)
├── ui/                      # Pure presentational components (no side effects)
├── hooks/                   # Custom React hooks (data fetching, context)
├── services/
│   ├── database/            # PouchDB abstraction (MaintenanceDbService, KilometersDbService, NotesDbService, DueDatesDbService)
│   ├── csv/                 # CSV import/export via PapaParse
│   ├── cloudBackup/         # Backup file in the user's Google Drive, off unless VITE_ENABLE_CLOUD_SYNC=true
│   └── env/                 # Environment variable access
├── utils/
│   ├── business.ts          # Core domain logic: alerts, grouping, km calculations
│   ├── maintenanceRecord.ts # Rules for a valid Maintenance or Manual km: forms, CSV import and cloud backup use them
│   ├── dueDateRecord.ts     # Rules for a valid Due date: the form and cloud backup use them
│   ├── dateUtils.ts         # Date parsing/formatting (Italian locale: "10 mag 2025")
│   └── csvUtils.ts          # CSV helpers
└── types/                   # TypeScript interfaces (MaintenanceType, KilometersType, etc.)

test/                        # All test files (Vitest + React Testing Library)
```

**Data flow:** Components access data exclusively through hooks (`useFetchMaintenance`, `useFetchManualKm`, `useFetchDueDates`, `useDbContext`). The `DatabaseProvider` context wraps the app and provides one instance of each database service.

## Key Domain Concepts

**Maintenance types** (`MaintenanceType`): `"Tagliando"` (service), `"Gomme"` (tires), `"Revisione"` (inspection)

**Due date types** (`DueDateType`): `"Bollo"` (road tax), `"Assicurazione"` (insurance). At most one due date per type.

**Alert thresholds** (defined in `src/utils/business.ts`):

- Tagliando: ≥ 15,000 km since last OR ≥ 2 calendar years (Dec 2024 is due in Jan 2026)
- Gomme: ≥ 10,000 km since last
- Revisione: ≥ 24 months since last
- Bollo and Assicurazione: from 30 days before the due date, and after it until the user changes it

**Maintenance record shape:**

```typescript
{ _id: "mnt-{uuid}", _rev: string, data: string, km: number, costo: number, tipo: MaintenanceType, note?: string }
```

**Due date record shape:**

```typescript
{ _id: "due-bollo" | "due-assicurazione", _rev: string, tipo: DueDateType, scadenza: string }
```

Maintenance and km dates (`data`) are stored as Italian-locale strings (`"10 mag 2025"`), not ISO dates. A due date (`scadenza`) is stored as a `YYYY-MM-DD` day: read it with `fromDay`, because `new Date(text)` reads it as UTC.

**PouchDB IDs**: Maintenance records use `mnt-` prefix; km entries use their own prefix; due dates use `due-` and the type. PouchDB indexes are on `km`, `tipo`, and `data` fields.

## Formatting

Prettier has two configurations: `src/.prettierrc` (160 columns) for the app, `.prettierrc` (80 columns) for everything else. Run `npx prettier --write` on the files you change.

## Testing Conventions

- Test files live in `test/`, not co-located with source
- Setup file: `src/setupTests.ts` (cleanup after each test)
- Tests use Vitest globals (`describe`, `it`, `expect`) — no imports needed for those
- Ionic components require mocking in component tests (see `test/PageHeader.test.tsx` for the pattern)

## Agent skills

### Issue tracker

Issues and specs live as GitHub Issues in `faienz93/AutoBeauty`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
