export const ORDER_LIFECYCLE_STATES = [
  'DRAFT',
  'SUBMITTED',
  'BUYER_REVIEW',
  'OFFER_RECEIVED',
  'ACCEPTED',
  'CREATED',
  'CONFIRMED',
  'FULFILLMENT',
  'IN_TRANSIT',
  'DELIVERED',
  'COMPLETED',
  'SETTLED',
  'REJECTED',
  'CANCELLED',
  'DISPUTED',
] as const;

export type OrderLifecycleState = (typeof ORDER_LIFECYCLE_STATES)[number];

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['SUBMITTED', 'CANCELLED'],
  SUBMITTED: ['BUYER_REVIEW', 'REJECTED', 'CANCELLED'],
  BUYER_REVIEW: ['OFFER_RECEIVED', 'REJECTED', 'CANCELLED'],
  OFFER_RECEIVED: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['CONFIRMED', 'CANCELLED', 'DISPUTED'],
  CREATED: ['CONFIRMED', 'CANCELLED', 'DISPUTED'],
  CONFIRMED: ['FULFILLMENT', 'IN_TRANSIT', 'CANCELLED', 'DISPUTED'],
  FULFILLMENT: ['DELIVERED', 'COMPLETED', 'DISPUTED'],
  IN_TRANSIT: ['DELIVERED', 'COMPLETED', 'DISPUTED'],
  DELIVERED: ['COMPLETED', 'SETTLED', 'DISPUTED'],
  DISPUTED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  SETTLED: [],
  REJECTED: [],
  CANCELLED: [],
};

export function isValidOrderTransition(fromStatus: string, toStatus: string): boolean {
  const allowed = ALLOWED_TRANSITIONS[fromStatus];
  if (!allowed) return false;
  return allowed.includes(toStatus);
}
