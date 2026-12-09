# MANDISETU 2.0 — Design System Proposal & Page-by-Page Redesign Plan

**Date:** 2026-12-09  
**Goal:** Establish a cohesive agricultural fintech × enterprise SaaS design system and phased execution roadmap without breaking existing functional workflows or E2E/a11y contracts.

---

## 1. Design System Proposal

### Semantic Color Tokens (Light & Dark Modes)

- **Light Theme (Default):**
  - `--brand-primary: #123B2A` (Deep Forest)
  - `--brand-secondary: #315D3E` (Agricultural Green)
  - `--accent-harvest: #D5E8D3` (Harvest Green)
  - `--accent-gold: #F1B84B` (Harvest Gold — paired with `#18251E` dark ink on gold surfaces for WCAG AA contrast)
  - `--bg-canvas: #F3F5F2` (Soft Canvas)
  - `--bg-surface: #FFFFFF` (Pure White)
  - `--text-primary: #18251E`
  - `--text-secondary: #65736A` (darkened to `#4B5850` where small text requires `>=4.5:1` on `#F3F5F2`)
  - `--border-default: #E2E8E2`
- **Dark Theme (`[data-theme="dark"]`):**
  - Independently tuned slate-forest surfaces (`--bg-canvas: #0D1712`, `--bg-surface: #13221B`, `--border-default: #243B30`, `--text-primary: #ECF2ED`, `--text-secondary: #A9BBB0`, `--accent-gold: #F1B84B`).

### Typography, Spacing & Component Inventory

- **Typography:** `'Inter', 'Manrope', system-ui, 'Noto Sans Devanagari', 'Noto Sans Kannada', sans-serif`, `tabular-nums` for all currency/quantity values, clear hierarchy (`Display`, `H1–H3`, `Body`, `Small`, `Caption`, `Numeric`, `Button`).
- **Spacing & Shape:** 4/8-pt scale (`4, 8, 12, 16, 24, 32, 48px`), restrained radii (`8px, 12px, 16px`), subtle shadows, `prefers-reduced-motion` compliance.
- **Core Reusable Components (`apps/web/src/components/ui/`):**
  `AppShell`, `Sidebar`, `MobileNavigation`, `TopNavigation`, `PageHeader`, `Breadcrumbs`, `StatCard`, `PriceCard`, `MarketStatusBadge`, `VerificationBadge`, `SourceFreshnessIndicator`, `DataTable`, `SearchBar`, `FilterPanel`, `PriceChart`, `EmptyState`, `ErrorState`, `LoadingSkeleton`, `Toast`, `NotificationPanel`, `AccessibleModal`, `ProgressTimeline`, `Pagination`, `UserAvatar`, `LanguageSwitcher`.

---

## 2. Page-by-Page Redesign Plan

| Page                   | Planned Upgrades                                                                                                                                                                                                                            | Preserved Contracts                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Landing (`/`)**      | Value-prop hero (`"Make smarter selling decisions. Connect markets. Empower farmers."`), live mandi preview, How It Works, Farmer/FPO/Buyer benefits, Data Transparency, AI & Security trust, FAQ accordion, Footer.                        | Live `/market-prices` data, `VERIFIED_MARKET_DATA` badge, existing nav links.                                 |
| **Farmer (`/farmer`)** | Personalized greeting, notification panel, market overview cards, commodity/district/grade search & filters, 7D/30D trend chart, net realization breakdown, Gemini insights + Q&A, selling requests, offers, order timeline, FPO discovery. | Existing form labels (`Commodity`), `Generate AI Market Insight` CTA, deterministic `@mandisetu/shared` math. |
| **FPO (`/fpo`)**       | Participating farmers & KPIs, pool creation, visual collection progress, grade breakdown, contribution ledger, buyer offer review.                                                                                                          | `/fpos`, `/fpos/pools`, `/fpos/pools/:id/contribute` contracts.                                               |
| **Buyer (`/buyer`)**   | Search & filterable verified seller listings, produce cards with grade/qty/location/date, offer submission, negotiation & order timeline.                                                                                                   | `/buyers/verified`, `/orders/selling-requests`, `/orders/offers`, `/orders/:id/status`.                       |
| **Admin (`/admin`)**   | Platform overview KPIs, buyer verification queue, market data sources & ingestion status, audit logs table with filters, API/DB health indicator.                                                                                           | `/admin/analytics/overview`, `/buyers/pending`, `/buyers/:id/verify`, `/admin/audit-logs`, `/admin/sources`.  |

---

## 3. Implementation Sequence

1. **Phase 1 — Design System & Visual Foundations:** Semantic CSS tokens (light + dark), typography, reusable UI primitives (`StatCard`, `DataTable`, `LoadingSkeleton`, `EmptyState`, `ErrorState`, `Toast`, `NotificationPanel`, `AppShell` with `Sidebar` & `MobileNavigation`), and `docs/DESIGN_SYSTEM.md`.
2. **Phase 2 — Landing Page & Global Navigation:** Full 14-section landing experience + responsive shell.
3. **Phase 3 — Farmer Dashboard & Market Intelligence:** Modularized farmer dashboard, search/filters, and upgraded charts.
4. **Phase 4 — Net Realization & FPO Experience:** Signature calculator breakdown + FPO contribution/ledger visuals.
5. **Phase 5 — Buyer Marketplace & Admin Control Center:** Searchable B2B marketplace + enterprise admin tables & health panels.
6. **Phase 6 — Responsive (`320px–1440px`), Multilingual (`EN/HI/MR/KN`) & WCAG 2.2 AA Verification.**
7. **Phase 7 — Production Architecture, Security & Database Hardening.**
8. **Phase 8 — Performance, Lighthouse & Observability.**
9. **Phase 9 — Full Regression, Screenshots & Independent Evaluation Scorecard.**
