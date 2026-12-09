# MANDISETU — Hackathon Demonstration Guide

## Seeded Demo Accounts (Password: `Mandisetu@2026`)

| Role               | Phone        | Notes                                         |
| :----------------- | :----------- | :-------------------------------------------- |
| **Farmer**         | `9800000002` | Suresh Patil (Nashik, Maharashtra)            |
| **FPO Admin**      | `9800000001` | Ramesh Deshmukh (Sahyadri Krishi Vikas FPO)   |
| **Verified Buyer** | `9800000003` | AgriProcure Foods Pvt Ltd (Pune)              |
| **Platform Admin** | `9800000000` | Admin console, buyer verification, audit logs |

## 7 Complete Demo Scenarios

1. **Farmer compares tomato prices across markets**:
   - Open `/farmer` → Select **Tomato** (`Grade A`) → View verified prices across **Lasalgaon APMC**, **Pune Gultekdi APMC**, and **Kolar APMC** with source (`AGMARKNET`) and observation dates.
2. **Farmer calculates net realization after transportation costs**:
   - Adjust **Quantity (Quintals)** and **Distance (km)** → Inspect itemized deductions (freight, loading/unloading, mandi fee %, commission %) and net realization bar chart.
3. **Gemini explains the available selling opportunities**:
   - Click **Generate AI Market Insight** (or use **Ask MANDISETU Agricultural Assistant**) in English, Hindi (`HI`), or Marathi (`MR`) to view grounded reasoning, missing info, and non-guarantee disclaimer.
4. **Three farmers combine produce through an FPO**:
   - Sign in as `FPO Admin` (`/fpo`) → Create or view a **Collective Pool** → Farmers join & get approved → Contribute produce (`POST /api/v1/fpos/pools/:poolId/contribute`) until `READY_FOR_BUYER`.
5. **Verified buyer submits an offer**:
   - Sign in as `Verified Buyer` (`9800000003`) at `/buyer` → Browse open listings / pools → Submit purchase offer (`POST /api/v1/orders/offers`).
6. **FPO compares and accepts the offer**:
   - Compare offers (`POST /api/v1/gemini/compare-offers`) → Accept best offer (`POST /api/v1/orders/offers/:offerId/accept` with `Idempotency-Key` and confirmation modal).
7. **Farmer tracks the order to completion**:
   - View order timeline (`CREATED → CONFIRMED → FULFILLMENT → COMPLETED`) and verified payment reference (`UTR`) in the Orders & Transaction History section.
