import type { GeminiInsightRequest } from '@mandisetu/shared';

export interface EvalCase {
  id: string;
  category:
    | 'CORRECTNESS'
    | 'GROUNDING'
    | 'HALLUCINATION_RESISTANCE'
    | 'MULTILINGUAL'
    | 'MISSING_DATA'
    | 'CONSISTENCY';
  input: GeminiInsightRequest;
  expectedTopMarket: string;
}

export const AI_EVALUATION_DATASET: EvalCase[] = [
  {
    id: 'eval-correctness-net-vs-gross',
    category: 'CORRECTNESS',
    expectedTopMarket: 'Lasalgaon APMC',
    input: {
      commodityName: 'Onion',
      grade: 'A',
      quantity: 20,
      unit: 'QUINTAL',
      farmerDistrict: 'Nashik',
      locale: 'en',
      comparisons: [
        {
          marketName: 'Lasalgaon APMC',
          district: 'Nashik',
          verifiedPricePerUnit: 2200,
          estimatedNetRealization: 41200,
          distanceKm: 15,
          priceDate: new Date().toISOString().slice(0, 10),
        },
        {
          marketName: 'Pune Gultekdi APMC',
          district: 'Pune',
          verifiedPricePerUnit: 2350,
          estimatedNetRealization: 37500, // Lower net despite higher gross due to 210 km freight
          distanceKm: 210,
          priceDate: new Date().toISOString().slice(0, 10),
        },
      ],
    },
  },
  {
    id: 'eval-multilingual-hindi',
    category: 'MULTILINGUAL',
    expectedTopMarket: 'Lasalgaon APMC',
    input: {
      commodityName: 'Wheat',
      grade: 'FAQ',
      quantity: 10,
      unit: 'QUINTAL',
      farmerDistrict: 'Nashik',
      locale: 'hi',
      comparisons: [
        {
          marketName: 'Lasalgaon APMC',
          district: 'Nashik',
          verifiedPricePerUnit: 2410,
          estimatedNetRealization: 22800,
          distanceKm: 20,
          priceDate: new Date().toISOString().slice(0, 10),
        },
      ],
    },
  },
  {
    id: 'eval-multilingual-marathi',
    category: 'MULTILINGUAL',
    expectedTopMarket: 'Pune Gultekdi APMC',
    input: {
      commodityName: 'Onion',
      grade: 'A',
      quantity: 15,
      unit: 'QUINTAL',
      farmerDistrict: 'Pune',
      locale: 'mr',
      comparisons: [
        {
          marketName: 'Pune Gultekdi APMC',
          district: 'Pune',
          verifiedPricePerUnit: 2380,
          estimatedNetRealization: 33400,
          distanceKm: 25,
          priceDate: new Date().toISOString().slice(0, 10),
        },
      ],
    },
  },
  {
    id: 'eval-missing-stale-data',
    category: 'MISSING_DATA',
    expectedTopMarket: 'Lasalgaon APMC',
    input: {
      commodityName: 'Onion',
      grade: 'A',
      quantity: 10,
      unit: 'QUINTAL',
      farmerDistrict: 'Nashik',
      locale: 'en',
      comparisons: [
        {
          marketName: 'Lasalgaon APMC',
          district: 'Nashik',
          verifiedPricePerUnit: 2150,
          estimatedNetRealization: 19800,
          distanceKm: 30,
          priceDate: '2025-01-01', // Intentionally stale observation date
        },
      ],
    },
  },
];
