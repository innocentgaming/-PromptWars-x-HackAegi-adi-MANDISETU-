export const USER_ROLES = ['FARMER', 'FPO_ADMIN', 'BUYER', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const SUPPORTED_LOCALES = ['en', 'hi', 'mr', 'kn'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const COMMODITY_UNITS = ['QUINTAL', 'KG', 'TON'] as const;
export type CommodityUnit = (typeof COMMODITY_UNITS)[number];

export const QUALITY_GRADES = ['A', 'B', 'C', 'FAQ'] as const;
export type QualityGrade = (typeof QUALITY_GRADES)[number];

export const VERIFICATION_STATUSES = ['PENDING', 'VERIFIED', 'REJECTED'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const SELLING_REQUEST_STATUSES = [
  'OPEN',
  'POOLED',
  'MATCHED',
  'COMPLETED',
  'CANCELLED',
] as const;
export type SellingRequestStatus = (typeof SELLING_REQUEST_STATUSES)[number];

export const ORDER_STATUSES = [
  'CREATED',
  'CONFIRMED',
  'IN_TRANSIT',
  'DELIVERED',
  'SETTLED',
  'CANCELLED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const OFFER_STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN'] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];

export const FPO_MEMBERSHIP_STATUSES = ['PENDING', 'ACTIVE', 'SUSPENDED'] as const;
export type FpoMembershipStatus = (typeof FPO_MEMBERSHIP_STATUSES)[number];

/**
 * Distinguishes verified market records from AI-generated estimates.
 * Critical requirement: verified data must never be conflated with predictions.
 */
export const DATA_PROVENANCE = [
  'VERIFIED_MARKET_DATA',
  'ESTIMATED_CALCULATION',
  'AI_ADVISORY',
] as const;
export type DataProvenance = (typeof DATA_PROVENANCE)[number];
