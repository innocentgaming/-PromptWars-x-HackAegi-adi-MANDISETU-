import crypto from 'node:crypto';
import { recordAuditLog } from '../../lib/audit.js';
import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { isValidOrderTransition } from './order-lifecycle.js';

export async function acceptOfferAndCreateOrder(
  offerId: string,
  actorUserId: string,
  actorRole: string,
) {
  const offer = await prisma.buyerOffer.findUnique({
    where: { id: offerId },
    include: {
      sellingRequest: { include: { farmer: true } },
      pool: { include: { fpo: true } },
    },
  });
  if (!offer) {
    throw new NotFoundError('Buyer offer');
  }

  const isOwnerFarmer = offer.sellingRequest?.farmer.userId === actorUserId;
  const isPoolFpoAdmin = offer.pool?.fpo.adminUserId === actorUserId;
  if (!isOwnerFarmer && !isPoolFpoAdmin && actorRole !== 'ADMIN') {
    throw new ForbiddenError('Only the owning farmer, FPO admin, or admin can accept this offer');
  }

  const order = await prisma.$transaction(async (tx) => {
    const claimed = await tx.buyerOffer.updateMany({
      where: { id: offerId, status: 'PENDING' },
      data: { status: 'ACCEPTED' },
    });
    if (claimed.count === 0) {
      throw new ConflictError('Offer has already been accepted or closed');
    }

    if (offer.sellingRequestId) {
      await tx.sellingRequest.update({
        where: { id: offer.sellingRequestId },
        data: { status: 'MATCHED' },
      });
    }
    if (offer.poolId) {
      await tx.collectivePool.update({
        where: { id: offer.poolId },
        data: { status: 'SOLD' },
      });
    }

    const grossAmount = Math.round(offer.offeredPricePerUnit * offer.quantity * 100) / 100;
    const estimatedRealization = Math.round((grossAmount - offer.applicableCosts) * 100) / 100;
    const orderNumber = `MS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const createdOrder = await tx.order.create({
      data: {
        orderNumber,
        offerId: offer.id,
        buyerId: offer.buyerId,
        agreedPricePerUnit: offer.offeredPricePerUnit,
        quantity: offer.quantity,
        unit: offer.unit,
        grossAmount,
        estimatedRealization,
        status: 'CREATED',
        ...(offer.sellingRequestId ? { sellingRequestId: offer.sellingRequestId } : {}),
        ...(offer.poolId ? { poolId: offer.poolId } : {}),
      },
    });

    await tx.transactionEvent.create({
      data: {
        orderId: createdOrder.id,
        eventType: 'ORDER_CREATED',
        description: `Order ${orderNumber} created from accepted offer`,
        amount: grossAmount,
      },
    });

    return createdOrder;
  });

  await recordAuditLog({
    actorId: actorUserId,
    entityType: 'Order',
    entityId: order.id,
    action: 'ORDER_CREATED_FROM_OFFER',
    metadata: { offerId, orderNumber: order.orderNumber },
  });

  return order;
}

export async function transitionOrderStatus(params: {
  orderId: string;
  actorUserId: string;
  actorRole: string;
  status: string;
  referenceNo?: string | undefined;
  description?: string | undefined;
  actualRealization?: number | undefined;
  paymentVerified?: boolean | undefined;
}) {
  const existing = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: {
      transactions: true,
      buyer: { select: { userId: true } },
      sellingRequest: { include: { farmer: { select: { userId: true } } } },
      pool: { include: { fpo: { select: { adminUserId: true } } } },
    },
  });
  if (!existing) {
    throw new NotFoundError('Order');
  }

  const isParticipant =
    params.actorRole === 'ADMIN' ||
    existing.buyer.userId === params.actorUserId ||
    existing.sellingRequest?.farmer.userId === params.actorUserId ||
    existing.pool?.fpo.adminUserId === params.actorUserId;

  if (!isParticipant) {
    throw new ForbiddenError('Not authorized to update this order');
  }

  if (!isValidOrderTransition(existing.status, params.status)) {
    throw new AppError(
      `Invalid order status transition from ${existing.status} to ${params.status}`,
      400,
      'INVALID_STATE_TRANSITION',
    );
  }

  if (params.status === 'COMPLETED' || params.status === 'SETTLED') {
    const hasVerifiedPayment =
      Boolean(params.paymentVerified && params.referenceNo) ||
      existing.transactions.some((t) => t.eventType === 'PAYMENT_VERIFIED');
    if (!hasVerifiedPayment) {
      throw new AppError(
        'Cannot mark order as completed without a verified payment event or referenceNo',
        400,
        'PAYMENT_VERIFICATION_REQUIRED',
      );
    }
  }

  return prisma.$transaction(async (tx) => {
    if (params.paymentVerified && params.referenceNo) {
      await tx.transactionEvent.create({
        data: {
          orderId: params.orderId,
          eventType: 'PAYMENT_VERIFIED',
          description: `Verified payment recorded (${params.referenceNo})`,
          referenceNo: params.referenceNo,
          ...(params.actualRealization !== undefined ? { amount: params.actualRealization } : {}),
        },
      });
    }

    const order = await tx.order.update({
      where: { id: params.orderId },
      data: {
        status: params.status,
        ...(params.actualRealization !== undefined
          ? { actualRealization: params.actualRealization }
          : {}),
      },
    });

    await tx.transactionEvent.create({
      data: {
        orderId: params.orderId,
        eventType: params.status,
        description: params.description ?? `Order status updated to ${params.status}`,
        ...(params.referenceNo !== undefined ? { referenceNo: params.referenceNo } : {}),
      },
    });

    return order;
  });
}
