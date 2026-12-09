# MANDISETU — Market Data Sources & Net Realization Engine

## 1. Integrated Agricultural Market Data Sources

1. **AGMARKNET / Government Open Data Platform (`data.gov.in`)**
   - **Resource**: _Current Daily Price of Various Commodities from Various Markets (Mandi)_ (`resource_id=9ef84268-d588-465a-a308-a864a43d0070`)
   - **License**: Government Open Data License – India (GODL)
   - **Access**: Requires `DATA_GOV_API_KEY` in `.env` (`POST /api/v1/market-prices/sync` for `ADMIN`).
   - **Batch Ingestion**: `POST /api/v1/market-prices/ingest` accepts normalized or raw AGMARKNET-format records with duplicate detection and price-range validation (`minPrice <= modalPrice <= maxPrice`).

## 2. Normalization & Data Integrity

- **Commodity Aliases**: Maps local names (e.g., `Piyaz` → `Onion`, `Gehu` → `Wheat`).
- **Grade Normalization**: Normalizes `Large`/`Grade A` → `A`, `Medium`/`Grade B` → `B`, `Small`/`Grade C` → `C`, default `FAQ`.
- **Unit Conversion**: `@mandisetu/shared` converts `KG`, `QUINTAL` (100 kg), and `TON` (1000 kg) explicitly before any revenue calculation or comparison.
- **Duplicate Detection**: Prevents duplicate `(marketId, commodityId, grade, unit, observationDate, sourceName)` records.
- **Freshness Tracking**: `PriceSource.lastSyncedAt` tracks last sync; observations are classified as `FRESH` ($\le 1$ day), `RECENT` ($\le 7$ days), or `STALE` ($> 7$ days).

## 3. Opportunity Ranking Formula

Each market receives a transparent 0–100 composite score:

- **Estimated Net Realization**: 50%
- **Data Freshness**: 20%
- **Price Reliability (Verified + Official Source)**: 15%
- **Distance / Logistics Suitability**: 15%

Any missing coordinates, assumed handling charges, or stale observations (> 7 days) set `isUncertain: true` and list explicit `missingDataFlags`.

## 4. Known Limitations

- Live sync from `data.gov.in` requires an active `DATA_GOV_API_KEY`; without it, `/sync` skips safely and local seeded records are used.
- When exact farm/market GPS coordinates are absent, road distance defaults to user-supplied or assumed distance (`assumedDistanceKm`).
