# AutoBeauty — Project Specification

## Overview

AutoBeauty is a free, open-source mobile application for tracking vehicle maintenance. It allows car owners to log maintenance events, monitor their vehicle's status in real-time, and receive automatic alerts when a service is overdue — all without any backend or internet connection required.

**App ID:** `auto.beauty.app`
**Version:** 1.3
**Language:** Italian (UI), TypeScript (codebase)
**License:** Open Source

---

## Features

### Maintenance Tracking

- Register maintenance events for three types: **Tagliando** (oil service), **Gomme** (tires), **Revisione** (vehicle inspection)
- Each record stores: date, km at time of service, cost (EUR), type, optional notes (max 100 characters)

### Automatic Alert System

Alerts are computed client-side based on configurable thresholds:

| Type                   | Trigger Condition                                             |
| ---------------------- | ------------------------------------------------------------- |
| Gomme (Tires)          | km difference from last change ≥ 10,000 km                    |
| Tagliando (Service)    | km difference ≥ 15,000 km **OR** ≥ 2 years since last service |
| Revisione (Inspection) | ≥ 24 months since last inspection                             |

### Dashboard

- Summary stats: total maintenances, current km, days since last maintenance
- One status card per maintenance type (most recent only)
- Visual indicator: green (OK) / red (Maintenance needed)

### Manual Odometer Entry

- Dedicated screen to input the current vehicle km
- Used alongside maintenance km to compute the most accurate current mileage

### Data Management

- **Import** maintenance history and manual km via CSV (PapaParse, Italian number formatting supported)
- **Export** full history and manual km as pipe-delimited CSV (native share sheet on mobile, browser download on web)
- **Download CSV template** for guided data entry
- **Delete all data** with confirmation dialog

---

## Tech Stack

### Languages & Frameworks

| Category             | Technology       | Version |
| -------------------- | ---------------- | ------- |
| Language             | TypeScript       | ~5.6.2  |
| Frontend Framework   | React            | ^18.3.1 |
| UI Component Library | Ionic React      | ^8.4.1  |
| Routing              | React Router DOM | 5.3.4   |
| Form Management      | React Hook Form  | ^7.62.0 |

### Data & Storage

| Category                | Technology                     | Version |
| ----------------------- | ------------------------------ | ------- |
| Embedded Database       | PouchDB                        | ^9.0.0  |
| DB Query Plugin         | pouchdb-find                   | ^9.0.0  |
| SQLite Adapter (mobile) | pouchdb-adapter-cordova-sqlite | ^2.0.8  |
| SQLite Storage          | cordova-sqlite-storage         | ^7.0.0  |

> Data is stored locally on the device (IndexedDB on web, SQLite on native). No external backend. An optional backup goes to the user's own Google Drive, off by default.

### Mobile Platform

| Category               | Technology            | Version |
| ---------------------- | --------------------- | ------- |
| Cross-platform runtime | Capacitor             | 7.2.0   |
| Target Platforms       | Android, iOS          | —       |
| File I/O               | @capacitor/filesystem | ^7.1.1  |
| Native Share           | @capacitor/share      | ^7.0.2  |
| Device Info            | @capacitor/device     | ^7.0.2  |

### Utilities

| Category             | Technology | Version |
| -------------------- | ---------- | ------- |
| CSV Parsing          | PapaParse  | ^5.5.2  |
| Reactive programming | RxJS       | ^7.8.2  |
| ID generation        | uuid       | ^11.0.5 |
| Icons                | Ionicons   | ^7.4.0  |

### Build & Dev Tools

| Category          | Technology                 | Version         |
| ----------------- | -------------------------- | --------------- |
| Bundler           | Vite                       | ^6.0.5          |
| Test Framework    | Vitest                     | ^4.0.6          |
| Test Environment  | jsdom                      | ^27.1.0         |
| Component Testing | @testing-library/react     | ^16.3.0         |
| Coverage          | @vitest/coverage-v8        | ^4.0.6          |
| Linting           | ESLint + typescript-eslint | 9.17.0 / 8.18.2 |
| Formatting        | Prettier                   | 3.6.2           |

---

## Architecture

### Patterns

- **Context + Provider**: `DatabaseProvider` wraps the app and exposes two PouchDB instances via React Context. Custom hooks (`useMaintenanceDb`, `useKilometersDb`) consume these contexts throughout the component tree.
- **Abstract Service Class**: `PouchDbService` is an abstract base class providing generic CRUD and query methods. `MaintenanceDbService` and `LastKmDbService` extend it with domain-specific indexes.
- **Custom Hooks for Data Fetching**: `useFetchMaintenances` and `useFetchManualKm` encapsulate all DB read logic.
- **Pure Business Logic**: `utils/business.ts` contains all threshold and status computation as pure functions, fully decoupled from React and independently unit-tested.
- **Environment-Driven DB Naming**: Database table names are injected via Vite env vars (`VITE_ENV_NAME`, `VITE_<ENV>_CAR_TABLE`, `VITE_<ENV>_KM_TABLE`), enabling separate test and production databases.

### Project Structure

```
AutoBeauty/
├── src/
│   ├── App.tsx                    # Root: routing, tab bar, DatabaseProvider
│   ├── pages/                     # Route-level screens
│   │   ├── HomePage.tsx           # Dashboard
│   │   ├── ListCarMaintenance.tsx # Full history list
│   │   ├── NewMaintenance.tsx     # Add maintenance form
│   │   ├── UpdateMaitenance.tsx   # Edit maintenance form
│   │   ├── NewManualKmPage.tsx    # Manual odometer update
│   │   ├── Setting.tsx            # Import / Export / Delete
│   │   └── InfoPage.tsx           # App info and thresholds
│   ├── components/                # Reusable UI components
│   ├── services/
│   │   ├── database/              # PouchDB service layer + React Context
│   │   ├── csv/                   # PapaParse wrapper (CsvService<T>)
│   │   └── env/                   # Environment variable helper
│   ├── hooks/                     # Custom React hooks
│   ├── utils/
│   │   ├── business.ts            # Core domain logic (thresholds, status)
│   │   ├── dateUtils.ts           # Date formatting (Italian locale)
│   │   └── csvUtils.ts            # CSV export strategies (native vs web)
│   ├── types/                     # TypeScript interfaces and constants
│   └── ui/                        # Presentation-only components
├── test/                          # Unit tests
├── android/                       # Capacitor Android project
├── ios/                           # Capacitor iOS project
└── resources/                     # App icons and splash screens
```

---

## Testing

| File                       | Coverage Area                                        |
| -------------------------- | ---------------------------------------------------- |
| `test/business.test.ts`    | Maintenance threshold logic, km grouping, edge cases |
| `test/dateUtils.test.ts`   | Date parsing and formatting utilities                |
| `test/CsvService.test.ts`  | CSV import/export logic                              |
| `test/PageHeader.test.tsx` | PageHeader component rendering                       |

Test runner: **Vitest** with **jsdom** environment and `@testing-library/react`.

---

## Roadmap

- [ ] Release the optional backup to the user's own Google Drive (built, behind `VITE_ENABLE_CLOUD_SYNC`)
- [ ] Sentry integration for error tracking
- [ ] Multilingual support (currently Italian-only UI)
- [ ] Performance: fix loader on first app startup
- [ ] Expanded vehicle type support
