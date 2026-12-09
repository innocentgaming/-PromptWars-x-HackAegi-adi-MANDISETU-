# MANDISETU — Market Data & Seed Provenance Audit

**Date:** 2026-12-09

## 1. Data Classification Rules

- **`DEMO_SAMPLE` (`isVerified: false`, `isOfficial: false`):** Used exclusively by `apps/api/prisma/seed.ts` with fixed reference dates (`2026-12-01`, `2026-11-30`). Production seeding is blocked unless `ALLOW_DEMO_SEED=true` is explicitly provided.
- **`AGMARKNET_KAGGLE` (`isVerified: false`, `isOfficial: false`):** Historical dataset imported via `scripts/import_kaggle_mandi.py`.
- **`AGMARKNET` (`isVerified: true`, `isOfficial: true`):** Official observations ingested via `syncFromDataGovIn` or admin-verified `POST /api/v1/market-prices` entries.

## 2. Frontend & API Enforcement

- [LandingPage.tsx](file:///d:/ageis%20hack/apps/web/src/pages/LandingPage.tsx) checks `prices.every((p) => p.isVerified)` and displays `Sample / Historical Reference (Non-Live)` rather than `Verified Market Data` when sample/unverified rows are shown, along with per-row `(Verified)` vs `(Sample)` labels.
- Missing `DATA_GOV_API_KEY` returns an explicit skip/unavailable summary (`ingestion.service.ts`) without fabricating prices.
