import { Prisma } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { buildApp } from './app.js';
import { env, validateProductionSecrets } from './config/env.js';
import { apiCache } from './lib/cache.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  errorHandler,
} from './lib/errors.js';
import { prisma } from './lib/prisma.js';
import { compareBuyerOffersWithAi } from './modules/gemini/gemini.service.js';
import { syncFromDataGovIn } from './modules/market-prices/ingestion.service.js';

describe('MANDISETU V3 Phase 4 — Deep Coverage & Branch Hardening', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('covers /ready endpoint and apiCache TTL + prefix invalidation', async () => {
    const readyRes = await app.inject({ method: 'GET', url: '/ready' });
    expect(readyRes.statusCode).toBe(200);
    expect(readyRes.json().data.ready).toBe(true);

    apiCache.set('v3:test:1', { ok: true }, 50);
    expect(apiCache.get('v3:test:1')).toEqual({ ok: true });
    apiCache.invalidatePrefix('v3:test:');
    expect(apiCache.get('v3:test:1')).toBeNull();

    apiCache.set('v3:exp', { ok: true }, -1);
    expect(apiCache.get('v3:exp')).toBeNull();
  });

  it('covers centralized errorHandler branches (AppError, Prisma P2002/P2025/P2003, 500)', () => {
    const makeReply = () => {
      let code = 200;
      let body: unknown = null;
      const reply = {
        status(c: number) {
          code = c;
          return reply;
        },
        send(b: unknown) {
          body = b;
          return reply;
        },
        getCode: () => code,
        getBody: () => body,
      };
      return reply;
    };
    const fakeReq = { id: 'req-err-1', log: { error: vi.fn() } } as never;

    for (const err of [
      new UnauthorizedError(),
      new ForbiddenError(),
      new NotFoundError('Pool'),
      new ConflictError('Duplicate'),
    ]) {
      const r = makeReply();
      errorHandler(err, fakeReq, r as never);
      expect(r.getCode()).toBe(err.statusCode);
    }

    for (const [prismaCode, expectedHttp] of [
      ['P2002', 409],
      ['P2025', 404],
      ['P2003', 400],
    ] as const) {
      const r = makeReply();
      const pErr = new Prisma.PrismaClientKnownRequestError('prisma err', {
        code: prismaCode,
        clientVersion: '6.0.0',
      });
      errorHandler(pErr, fakeReq, r as never);
      expect(r.getCode()).toBe(expectedHttp);
    }

    const r500 = makeReply();
    errorHandler(new Error('Unexpected crash'), fakeReq, r500 as never);
    expect(r500.getCode()).toBe(500);
  });

  it('covers FPO creation, member listing, pool creation, grade/unit mismatch, and valid contribution', async () => {
    const suffix = `${Date.now()}`.slice(-6);
    const fpoPhone = `9822${suffix}`;
    const farmerPhone = `9823${suffix}`;

    const fpoReg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'FPO Lead',
        phone: fpoPhone,
        password: 'Password123!',
        role: 'FPO_ADMIN',
        preferredLocale: 'en',
      },
    });
    const fpoToken = fpoReg.json().data.token as string;

    const farmerReg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Pool Farmer',
        phone: farmerPhone,
        password: 'Password123!',
        role: 'FARMER',
        preferredLocale: 'en',
      },
    });
    const farmerToken = farmerReg.json().data.token as string;
    await app.inject({
      method: 'PUT',
      url: '/api/v1/farmers/me',
      headers: { authorization: `Bearer ${farmerToken}` },
      payload: { district: 'Nashik', state: 'Maharashtra', primaryCrops: 'Onion' },
    });

    const fpoCreate = await app.inject({
      method: 'POST',
      url: '/api/v1/fpos',
      headers: { authorization: `Bearer ${fpoToken}` },
      payload: {
        name: `Nashik Agro FPO ${suffix}`,
        registrationNumber: `REG-${suffix}`,
        district: 'Nashik',
        state: 'Maharashtra',
      },
    });
    expect(fpoCreate.statusCode).toBe(201);
    const fpoId = fpoCreate.json().data.id as string;

    const invite = await app.inject({
      method: 'POST',
      url: `/api/v1/fpos/${fpoId}/invite`,
      headers: { authorization: `Bearer ${fpoToken}` },
      payload: { phone: farmerPhone, role: 'MEMBER' },
    });
    expect(invite.statusCode).toBe(201);
    const membershipId = invite.json().data.id as string;

    const members = await app.inject({
      method: 'GET',
      url: `/api/v1/fpos/${fpoId}/members`,
      headers: { authorization: `Bearer ${fpoToken}` },
    });
    expect(members.statusCode).toBe(200);
    expect(members.json().data.length).toBe(1);

    const commodity = await prisma.commodity.findFirstOrThrow();
    const poolCreate = await app.inject({
      method: 'POST',
      url: '/api/v1/fpos/pools',
      headers: { authorization: `Bearer ${fpoToken}` },
      payload: {
        fpoId,
        commodityId: commodity.id,
        grade: 'A',
        unit: 'QUINTAL',
        targetQuantity: 50,
      },
    });
    expect(poolCreate.statusCode).toBe(201);
    const poolId = poolCreate.json().data.id as string;

    const mismatch = await app.inject({
      method: 'POST',
      url: `/api/v1/fpos/pools/${poolId}/contribute`,
      headers: { authorization: `Bearer ${farmerToken}` },
      payload: { quantity: 10, grade: 'B', unit: 'QUINTAL' },
    });
    expect(mismatch.statusCode).toBe(400);
    expect(mismatch.json().error.code).toBe('GRADE_UNIT_MISMATCH');

    const pendingContrib = await app.inject({
      method: 'POST',
      url: `/api/v1/fpos/pools/${poolId}/contribute`,
      headers: { authorization: `Bearer ${farmerToken}` },
      payload: { quantity: 10, grade: 'A', unit: 'QUINTAL' },
    });
    expect(pendingContrib.statusCode).toBe(403);

    const approveRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/fpos/${fpoId}/members/${membershipId}/approve`,
      headers: { authorization: `Bearer ${fpoToken}` },
      payload: { status: 'ACTIVE' },
    });
    expect(approveRes.statusCode).toBe(200);

    const okContrib = await app.inject({
      method: 'POST',
      url: `/api/v1/fpos/pools/${poolId}/contribute`,
      headers: { authorization: `Bearer ${farmerToken}` },
      payload: { quantity: 25, grade: 'A', unit: 'QUINTAL' },
    });
    expect(okContrib.statusCode).toBe(201);
    expect(okContrib.json().data.pool.currentQuantity).toBe(25);
  });

  it('covers selling request cancellation, unverified buyer offer guard, and offer comparison AI fallback', async () => {
    const suffix = `${Date.now()}`.slice(-6);
    const f1 = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Req Farmer',
        phone: `9831${suffix}`,
        password: 'Password123!',
        role: 'FARMER',
        preferredLocale: 'en',
      },
    });
    const f1Token = f1.json().data.token as string;
    await app.inject({
      method: 'PUT',
      url: '/api/v1/farmers/me',
      headers: { authorization: `Bearer ${f1Token}` },
      payload: { district: 'Pune', state: 'Maharashtra', primaryCrops: 'Tomato' },
    });

    const commodity = await prisma.commodity.findFirstOrThrow();
    const reqCreate = await app.inject({
      method: 'POST',
      url: '/api/v1/orders/selling-requests',
      headers: { authorization: `Bearer ${f1Token}` },
      payload: { commodityId: commodity.id, grade: 'A', quantity: 15, unit: 'QUINTAL' },
    });
    expect(reqCreate.statusCode).toBe(201);
    const reqId = reqCreate.json().data.id as string;

    const reqCancel = await app.inject({
      method: 'DELETE',
      url: `/api/v1/orders/selling-requests/${reqId}`,
      headers: { authorization: `Bearer ${f1Token}` },
    });
    expect(reqCancel.statusCode).toBe(200);
    expect(reqCancel.json().data.status).toBe('CANCELLED');

    const buyerReg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        name: 'Unverified Buyer',
        phone: `9832${suffix}`,
        password: 'Password123!',
        role: 'BUYER',
        preferredLocale: 'en',
      },
    });
    const buyerToken = buyerReg.json().data.token as string;
    await app.inject({
      method: 'PUT',
      url: '/api/v1/buyers/me',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: { businessName: 'Fresh Trade', district: 'Pune', state: 'Maharashtra' },
    });

    const unverifiedOffer = await app.inject({
      method: 'POST',
      url: '/api/v1/orders/offers',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        sellingRequestId: reqId,
        offeredPricePerUnit: 2200,
        quantity: 10,
        unit: 'QUINTAL',
      },
    });
    expect(unverifiedOffer.statusCode).toBe(403);

    const aiOffers = await compareBuyerOffersWithAi({
      commodityName: 'Onion',
      totalQuantity: 20,
      unit: 'QUINTAL',
      locale: 'en',
      offers: [
        {
          buyerName: 'Buyer A',
          offeredPricePerUnit: 2100,
          quantity: 20,
          applicableCosts: 500,
        },
        {
          buyerName: 'Buyer B',
          offeredPricePerUnit: 2250,
          quantity: 20,
          applicableCosts: 1200,
        },
      ],
    });
    expect(aiOffers.disclaimer).toContain('Not a guaranteed');
    expect(aiOffers.rankedOffers[0]?.buyerName).toBe('Buyer B');
    expect(aiOffers.missingInformation.length).toBe(2);
  });

  it('covers gemini HTTP routes (/insights, /assist, /compare-offers) and data.gov.in ingestion fallback + stubbed sync', async () => {
    const insightRes = await app.inject({
      method: 'POST',
      url: '/api/v1/gemini/insights',
      payload: {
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
            verifiedPricePerUnit: 2200,
            estimatedNetRealization: 21000,
            distanceKm: 20,
            priceDate: '2026-12-09',
          },
        ],
      },
    });
    expect(insightRes.statusCode).toBe(200);

    const assistRes = await app.inject({
      method: 'POST',
      url: '/api/v1/gemini/assist',
      payload: {
        question: 'Should I sell Onion today or compare Pune mandi?',
        commodityName: 'Onion',
        locale: 'en',
      },
    });
    expect(assistRes.statusCode).toBe(200);

    const cmpOffersRes = await app.inject({
      method: 'POST',
      url: '/api/v1/gemini/compare-offers',
      payload: {
        commodityName: 'Onion',
        totalQuantity: 10,
        unit: 'QUINTAL',
        locale: 'en',
        offers: [
          {
            buyerName: 'Buyer X',
            offeredPricePerUnit: 2300,
            quantity: 10,
            applicableCosts: 400,
          },
        ],
      },
    });
    expect(cmpOffersRes.statusCode).toBe(200);

    // Without DATA_GOV_API_KEY
    const prevKey = env.DATA_GOV_API_KEY;
    env.DATA_GOV_API_KEY = '';
    const skipped = await syncFromDataGovIn();
    expect(skipped.errors.length).toBeGreaterThan(0);

    // Controlled test double for data.gov.in response
    env.DATA_GOV_API_KEY = 'test-data-gov-key';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          records: [
            {
              commodity: 'Onion',
              market: 'Lasalgaon APMC',
              district: 'Nashik',
              state: 'Maharashtra',
              grade: 'A',
              min_price: '1800',
              max_price: '2400',
              modal_price: '2150',
              arrival_date: '09/12/2026',
            },
          ],
        }),
      }),
    );
    const synced = await syncFromDataGovIn();
    expect(synced.received).toBe(1);

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    await expect(syncFromDataGovIn()).rejects.toThrow('HTTP 503');

    vi.unstubAllGlobals();
    env.DATA_GOV_API_KEY = prevKey;

    const commodity = await prisma.commodity.findFirstOrThrow();
    const trendsRes = await app.inject({
      method: 'GET',
      url: `/api/v1/market-prices/trends?commodityId=${commodity.id}&days=30`,
    });
    expect(trendsRes.statusCode).toBe(200);

    const verifiedBuyersRes = await app.inject({
      method: 'GET',
      url: '/api/v1/buyers/verified',
    });
    expect(verifiedBuyersRes.statusCode).toBe(200);

    const poolsRes = await app.inject({
      method: 'GET',
      url: '/api/v1/fpos/pools',
    });
    expect(poolsRes.statusCode).toBe(200);
  });

  it('rejects weak, placeholder, and low-entropy JWT secrets in production and accepts strong secrets', () => {
    const base = { ...env, NODE_ENV: 'production' as const };
    expect(
      validateProductionSecrets({
        ...base,
        JWT_SECRET: 'mandisetu-local-dev-secret-key-change-in-prod-2026',
      }).length,
    ).toBeGreaterThan(0);
    expect(
      validateProductionSecrets({
        ...base,
        JWT_SECRET: 'replace-with-a-minimum-32-character-random-secret-key',
      }).length,
    ).toBeGreaterThan(0);
    expect(
      validateProductionSecrets({
        ...base,
        JWT_SECRET: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      }).length,
    ).toBeGreaterThan(0);
    expect(
      validateProductionSecrets({
        ...base,
        JWT_SECRET: 'p9X!kL2#mQ8$vR4@zN7^wB3&cF6*jH1%yT5',
      }),
    ).toEqual([]);
  });
});
