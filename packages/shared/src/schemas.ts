import { z } from 'zod';
import { COMMODITY_UNITS, QUALITY_GRADES, SUPPORTED_LOCALES } from './enums.js';

export const PUBLIC_REGISTER_ROLES = ['FARMER', 'FPO_ADMIN', 'BUYER'] as const;

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9]{10,15}$/, 'Phone must be 10-15 digits'),
  password: z.string().min(8).max(128),
  role: z.enum(PUBLIC_REGISTER_ROLES).default('FARMER'),
  preferredLocale: z.enum(SUPPORTED_LOCALES).default('en'),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  phone: z.string().trim().min(10).max(15),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const marketPriceQuerySchema = z.object({
  commodityId: z.string().optional(),
  marketId: z.string().optional(),
  state: z.string().optional(),
  district: z.string().optional(),
  grade: z.enum(QUALITY_GRADES).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export type MarketPriceQuery = z.infer<typeof marketPriceQuerySchema>;

export const netRealizationInputSchema = z.object({
  commodityName: z.string().min(1),
  grade: z.enum(QUALITY_GRADES),
  unit: z.enum(COMMODITY_UNITS).default('QUINTAL'),
  quantity: z.number().positive(),
  quotedPricePerUnit: z.number().nonnegative(),
  distanceKm: z.number().nonnegative(),
  transportRatePerKmPerUnit: z.number().nonnegative().default(2.5),
  loadingUnloadingCost: z.number().nonnegative().default(0),
  mandiFeePercent: z.number().min(0).max(20).default(1.5),
  commissionPercent: z.number().min(0).max(20).default(2.0),
  packagingCost: z.number().nonnegative().default(0),
});
export type NetRealizationInput = z.infer<typeof netRealizationInputSchema>;

export const geminiInsightRequestSchema = z.object({
  commodityName: z.string().min(1),
  grade: z.enum(QUALITY_GRADES),
  quantity: z.number().positive(),
  unit: z.enum(COMMODITY_UNITS).default('QUINTAL'),
  farmerDistrict: z.string().min(2),
  locale: z.enum(SUPPORTED_LOCALES).default('en'),
  comparisons: z
    .array(
      z.object({
        marketName: z.string(),
        district: z.string(),
        verifiedPricePerUnit: z.number(),
        estimatedNetRealization: z.number(),
        distanceKm: z.number(),
        priceDate: z.string(),
      }),
    )
    .min(1)
    .max(10),
});
export type GeminiInsightRequest = z.infer<typeof geminiInsightRequestSchema>;

export const createSellingRequestSchema = z.object({
  commodityId: z.string().min(1),
  grade: z.enum(QUALITY_GRADES),
  quantity: z.number().positive(),
  unit: z.enum(COMMODITY_UNITS).default('QUINTAL'),
  expectedPricePerUnit: z.number().positive().optional(),
  fpoId: z.string().optional(),
  notes: z.string().max(500).optional(),
});
export type CreateSellingRequestInput = z.infer<typeof createSellingRequestSchema>;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const createFpoSchema = z.object({
  name: z.string().trim().min(3).max(150),
  registrationNumber: z.string().trim().min(4).max(60),
  district: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
});
export type CreateFpoInput = z.infer<typeof createFpoSchema>;

export const createOfferSchema = z.object({
  sellingRequestId: z.string().min(1).optional(),
  poolId: z.string().min(1).optional(),
  offeredPricePerUnit: z.number().positive(),
  quantity: z.number().positive(),
  unit: z.enum(COMMODITY_UNITS).default('QUINTAL'),
  notes: z.string().max(500).optional(),
});
export type CreateOfferInput = z.infer<typeof createOfferSchema>;

export const updateOrderStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'IN_TRANSIT', 'DELIVERED', 'SETTLED', 'CANCELLED']),
  referenceNo: z.string().max(100).optional(),
  description: z.string().max(300).optional(),
});
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
