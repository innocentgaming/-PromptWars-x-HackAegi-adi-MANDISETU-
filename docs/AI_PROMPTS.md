# MANDISETU — Gemini AI Prompt Engineering & Safeguards

## 1. Design Principles

1. **Deterministic Math First**: All financial calculations (`grossRevenue`, `transportCost`, `mandiFee`, `commissionFee`, `estimatedNetRealization`) are computed deterministically by `@mandisetu/shared` before invoking Gemini. Gemini never performs or overrides financial arithmetic.
2. **Strict Grounding**: Prompts inject verified `MarketPrice` records (with `observationDate`, `sourceName`, and `freshness`), `Fpo` records, and verified `BuyerProfile` records.
3. **Explainable JSON Contracts**: Every response is validated with Zod (`explainableInsightOutputSchema` / `assistantOutputSchema`) and must include `whySuggested`, `supportingData`, `costsConsidered`, `missingInformation`, and `uncertainties`.
4. **No Guarantees / No Hallucinations**: `validateSafeguards()` rejects outputs containing profit/price guarantees (`"guaranteed profit"`, `"100% certain"`, etc.) and triggers deterministic fallback.

## 2. Dedicated Prompt Templates (`apps/api/src/modules/gemini/prompts.ts`)

| Task Type                     | Purpose                                                                           |
| :---------------------------- | :-------------------------------------------------------------------------------- |
| `PRICE_ANALYSIS`              | Explains min/max/modal price spreads and data freshness                           |
| `MARKET_COMPARISON`           | Contrasts gross modal prices vs. net realization after distance/fees              |
| `SELLING_RECOMMENDATION`      | Ranks options with quality, grade, and freight caveats                            |
| `COST_INTERPRETATION`         | Explains transport, mandi fee %, commission %, and handling impact                |
| `FPO_DISCOVERY`               | Explains collective pooling benefits for smallholders                             |
| `FARMER_ASSISTANT`            | Grounded Q&A over verified prices, FPOs, and verified buyers                      |
| `MULTILINGUAL_SIMPLIFICATION` | Simplifies insights into English, Hindi (`hi`), Marathi (`mr`), or Kannada (`kn`) |

## 3. Reliability & Monitoring

- **Timeout**: `12,000 ms` per Gemini request.
- **Retry Policy**: Up to 2 attempts with backoff before deterministic fallback.
- **Rate Limiting**: `20 req/min` on `/api/v1/gemini/*` in non-test environments.
- **Usage Logging**: Every call logs `taskType`, `modelName`, `promptTokens`, `completionTokens`, `totalTokens`, `latencyMs`, and `isFallback` to `AiAdvisoryLog`.
