# MANDISETU — Database Design Proposal

## 1. Overview

The relational schema is defined in `apps/api/prisma/schema.prisma`.

- **Local Development**: SQLite (`file:./dev.db`) for zero-friction onboarding and deterministic tests.
- **Staging / Production**: PostgreSQL (switch `provider = "postgresql"` in `schema.prisma` and supply a `postgresql://` `DATABASE_URL`).

## 2. Core Entities & Relationships

1. **Identity & Profiles**
   - `User` (`id`, `name`, `phone` unique, `passwordHash`, `role`, `preferredLocale`)
   - `FarmerProfile` (1:1 with `User`, N:1 optional with `Fpo`)
   - `BuyerProfile` (1:1 with `User`, includes `gstNumber`, `licenseNumber`, `verificationStatus`)
   - `Fpo` (managed by `User` with `FPO_ADMIN` role; aggregates `FarmerProfile`, `SellingRequest`, and `CollectivePool`)

2. **Market Intelligence**
   - `Commodity` (`name`, `category`, `defaultUnit`, `hsnCode`)
   - `Market` (`name`, `apmcCode` unique, `district`, `state`, `mandiFeePct`)
   - `MarketPrice` (links `Market` + `Commodity`, stores `grade`, `unit`, `minPrice`, `maxPrice`, `modalPrice`, `priceDate`, `sourceName`, `isVerified`)

3. **Collective Selling & Order Fulfillment**
   - `SellingRequest` (farmer supply intent; can be linked to an `Fpo` and `CollectivePool`)
   - `CollectivePool` (FPO-managed bulk lot aggregating multiple `SellingRequest`s)
   - `Order` (matches a `SellingRequest` or `CollectivePool` to a verified `BuyerProfile` at an agreed price)
   - `TransactionEvent` (append-only audit trail for `ORDER_CREATED`, `PAYMENT_ESCROWED`, `DISPATCHED`, `DELIVERED`, `SETTLED`)

4. **Platform Support**
   - `Notification` (per-user alerts across `IN_APP`, `SMS`, `WHATSAPP`)
   - `AiAdvisoryLog` (audit log of Gemini prompts, model used, fallback flag, and locale)

## 3. Indexing Strategy

- `MarketPrice`: composite indexes on `(commodityId, priceDate)` and `(marketId, priceDate)` for fast price-comparison queries.
- `Order` & `SellingRequest`: indexed on `status` for operational dashboards.
- `TransactionEvent`: indexed on `(orderId, recordedAt)` for chronological order timelines.
