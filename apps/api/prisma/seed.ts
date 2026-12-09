import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    console.error(
      'CRITICAL: Refusing to seed demo users, buyers, FPOs, or sample prices in production without ALLOW_DEMO_SEED=true.',
    );
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash('Mandisetu@2026', 10);

  const adminUser = await prisma.user.upsert({
    where: { phone: '9800000000' },
    update: {},
    create: {
      name: 'Platform Admin',
      phone: '9800000000',
      passwordHash,
      role: 'ADMIN',
      preferredLocale: 'en',
    },
  });

  const fpoAdmin = await prisma.user.upsert({
    where: { phone: '9800000001' },
    update: {},
    create: {
      name: 'Ramesh Deshmukh',
      phone: '9800000001',
      passwordHash,
      role: 'FPO_ADMIN',
      preferredLocale: 'mr',
    },
  });

  const farmerUser = await prisma.user.upsert({
    where: { phone: '9800000002' },
    update: {},
    create: {
      name: 'Suresh Patil',
      phone: '9800000002',
      passwordHash,
      role: 'FARMER',
      preferredLocale: 'hi',
    },
  });

  const buyerUser = await prisma.user.upsert({
    where: { phone: '9800000003' },
    update: {},
    create: {
      name: 'AgriProcure Foods Pvt Ltd',
      phone: '9800000003',
      passwordHash,
      role: 'BUYER',
      preferredLocale: 'en',
    },
  });

  const fpo = await prisma.fpo.upsert({
    where: { registrationNumber: 'FPO-MH-2024-101' },
    update: {},
    create: {
      name: 'Sahyadri Krishi Vikas FPO',
      registrationNumber: 'FPO-MH-2024-101',
      district: 'Nashik',
      state: 'Maharashtra',
      adminUserId: fpoAdmin.id,
      verificationStatus: 'VERIFIED',
    },
  });

  const farmerProfile = await prisma.farmerProfile.upsert({
    where: { userId: farmerUser.id },
    update: {},
    create: {
      userId: farmerUser.id,
      village: 'Niphad',
      district: 'Nashik',
      state: 'Maharashtra',
      pincode: '422303',
      farmSizeAcres: 6.5,
      primaryCrops: 'Onion, Wheat, Soybean',
      fpoId: fpo.id,
    },
  });

  await prisma.fpoMembership.upsert({
    where: { fpoId_farmerId: { fpoId: fpo.id, farmerId: farmerProfile.id } },
    update: {},
    create: {
      fpoId: fpo.id,
      farmerId: farmerProfile.id,
      role: 'MEMBER',
      status: 'ACTIVE',
    },
  });

  const buyerProfile = await prisma.buyerProfile.upsert({
    where: { userId: buyerUser.id },
    update: {},
    create: {
      userId: buyerUser.id,
      businessName: 'AgriProcure Foods Pvt Ltd',
      gstNumber: '27AABCA1234F1Z5',
      licenseNumber: 'APMC-BUY-8891',
      district: 'Pune',
      state: 'Maharashtra',
      verificationStatus: 'VERIFIED',
      verifiedAt: new Date(),
    },
  });

  const existingVerifications = await prisma.buyerVerificationRecord.count({
    where: { buyerId: buyerProfile.id },
  });
  if (existingVerifications === 0) {
    await prisma.buyerVerificationRecord.create({
      data: {
        buyerId: buyerProfile.id,
        reviewerId: adminUser.id,
        decision: 'VERIFIED',
        documentRef: 'GST-27AABCA1234F1Z5',
        notes: 'Initial verified buyer onboarding',
      },
    });
  }

  const gradeA = await prisma.grade.upsert({
    where: { code: 'A' },
    update: {},
    create: {
      code: 'A',
      label: 'Grade A (Export / Premium)',
      description: 'Uniform size, low moisture',
    },
  });
  const gradeFaq = await prisma.grade.upsert({
    where: { code: 'FAQ' },
    update: {},
    create: {
      code: 'FAQ',
      label: 'Fair Average Quality (FAQ)',
      description: 'Standard APMC mandi grade',
    },
  });

  const unitQuintal = await prisma.unit.upsert({
    where: { code: 'QUINTAL' },
    update: {},
    create: { code: 'QUINTAL', label: 'Quintal (100 kg)', kilogramsRatio: 100 },
  });
  await prisma.unit.upsert({
    where: { code: 'KG' },
    update: {},
    create: { code: 'KG', label: 'Kilogram', kilogramsRatio: 1 },
  });

  const demoSource = await prisma.priceSource.upsert({
    where: { code: 'DEMO_SAMPLE' },
    update: {},
    create: {
      code: 'DEMO_SAMPLE',
      name: 'MANDISETU Sample Reference Dataset (Non-Live)',
      url: 'https://agmarknet.gov.in',
      isOfficial: false,
    },
  });

  await prisma.priceSource.upsert({
    where: { code: 'AGMARKNET' },
    update: {},
    create: {
      code: 'AGMARKNET',
      name: 'AGMARKNET (Directorate of Marketing & Inspection)',
      url: 'https://agmarknet.gov.in',
      isOfficial: true,
    },
  });

  const wheat = await prisma.commodity.upsert({
    where: { name: 'Wheat' },
    update: {},
    create: { name: 'Wheat', category: 'CEREAL', defaultUnit: 'QUINTAL', hsnCode: '1001' },
  });

  const onion = await prisma.commodity.upsert({
    where: { name: 'Onion' },
    update: {},
    create: { name: 'Onion', category: 'VEGETABLE', defaultUnit: 'QUINTAL', hsnCode: '0703' },
  });

  const tomato = await prisma.commodity.upsert({
    where: { name: 'Tomato' },
    update: {},
    create: { name: 'Tomato', category: 'VEGETABLE', defaultUnit: 'QUINTAL', hsnCode: '0702' },
  });

  const lasalgaon = await prisma.market.upsert({
    where: { apmcCode: 'MH-NSK-LAS' },
    update: {},
    create: {
      name: 'Lasalgaon APMC',
      apmcCode: 'MH-NSK-LAS',
      district: 'Nashik',
      state: 'Maharashtra',
      mandiFeePct: 1.0,
    },
  });

  const puneMandi = await prisma.market.upsert({
    where: { apmcCode: 'MH-PUN-GUL' },
    update: {},
    create: {
      name: 'Pune Gultekdi APMC',
      apmcCode: 'MH-PUN-GUL',
      district: 'Pune',
      state: 'Maharashtra',
      mandiFeePct: 1.5,
    },
  });

  const kolarMandi = await prisma.market.upsert({
    where: { apmcCode: 'KA-KOL-APM' },
    update: {},
    create: {
      name: 'Kolar APMC',
      apmcCode: 'KA-KOL-APM',
      district: 'Kolar',
      state: 'Karnataka',
      mandiFeePct: 1.5,
    },
  });

  const sampleDay1 = new Date('2026-12-01T00:00:00.000Z');
  const sampleDay0 = new Date('2026-11-30T00:00:00.000Z');

  const existingTomatoPrices = await prisma.marketPrice.count({
    where: { commodityId: tomato.id },
  });
  if (existingTomatoPrices === 0) {
    await prisma.marketPrice.createMany({
      data: [
        {
          marketId: lasalgaon.id,
          commodityId: tomato.id,
          gradeId: gradeA.id,
          unitId: unitQuintal.id,
          sourceId: demoSource.id,
          grade: 'A',
          unit: 'QUINTAL',
          minPrice: 1400,
          maxPrice: 1950,
          modalPrice: 1750,
          observationDate: sampleDay1,
          sourceName: 'DEMO_SAMPLE',
          isVerified: false,
        },
        {
          marketId: puneMandi.id,
          commodityId: tomato.id,
          gradeId: gradeA.id,
          unitId: unitQuintal.id,
          sourceId: demoSource.id,
          grade: 'A',
          unit: 'QUINTAL',
          minPrice: 1650,
          maxPrice: 2200,
          modalPrice: 1980,
          observationDate: sampleDay1,
          sourceName: 'DEMO_SAMPLE',
          isVerified: false,
        },
        {
          marketId: kolarMandi.id,
          commodityId: tomato.id,
          gradeId: gradeA.id,
          unitId: unitQuintal.id,
          sourceId: demoSource.id,
          grade: 'A',
          unit: 'QUINTAL',
          minPrice: 1500,
          maxPrice: 2050,
          modalPrice: 1820,
          observationDate: sampleDay0,
          sourceName: 'DEMO_SAMPLE',
          isVerified: false,
        },
      ],
    });
  }

  const existingOnionPrices = await prisma.marketPrice.count({
    where: { commodityId: onion.id },
  });
  if (existingOnionPrices === 0) {
    await prisma.marketPrice.createMany({
      data: [
        {
          marketId: lasalgaon.id,
          commodityId: onion.id,
          gradeId: gradeA.id,
          unitId: unitQuintal.id,
          sourceId: demoSource.id,
          grade: 'A',
          unit: 'QUINTAL',
          minPrice: 1850,
          maxPrice: 2350,
          modalPrice: 2150,
          observationDate: sampleDay1,
          sourceName: 'DEMO_SAMPLE',
          isVerified: false,
        },
        {
          marketId: puneMandi.id,
          commodityId: onion.id,
          gradeId: gradeA.id,
          unitId: unitQuintal.id,
          sourceId: demoSource.id,
          grade: 'A',
          unit: 'QUINTAL',
          minPrice: 2050,
          maxPrice: 2550,
          modalPrice: 2380,
          observationDate: sampleDay1,
          sourceName: 'DEMO_SAMPLE',
          isVerified: false,
        },
      ],
    });
  }

  const existingWheatPrices = await prisma.marketPrice.count({
    where: { commodityId: wheat.id },
  });
  if (existingWheatPrices === 0) {
    await prisma.marketPrice.createMany({
      data: [
        {
          marketId: lasalgaon.id,
          commodityId: wheat.id,
          gradeId: gradeFaq.id,
          unitId: unitQuintal.id,
          sourceId: demoSource.id,
          grade: 'FAQ',
          unit: 'QUINTAL',
          minPrice: 2280,
          maxPrice: 2520,
          modalPrice: 2410,
          observationDate: sampleDay1,
          sourceName: 'DEMO_SAMPLE',
          isVerified: false,
        },
        {
          marketId: puneMandi.id,
          commodityId: wheat.id,
          gradeId: gradeFaq.id,
          unitId: unitQuintal.id,
          sourceId: demoSource.id,
          grade: 'FAQ',
          unit: 'QUINTAL',
          minPrice: 2350,
          maxPrice: 2680,
          modalPrice: 2540,
          observationDate: sampleDay1,
          sourceName: 'DEMO_SAMPLE',
          isVerified: false,
        },
      ],
    });
  }

  const existingCharges = await prisma.handlingCharge.count();
  if (existingCharges === 0) {
    await prisma.handlingCharge.createMany({
      data: [
        { marketId: lasalgaon.id, chargeType: 'LOADING', amountPerUnit: 15, unit: 'QUINTAL' },
        { marketId: lasalgaon.id, chargeType: 'WEIGHING', amountPerUnit: 10, unit: 'QUINTAL' },
        { marketId: puneMandi.id, chargeType: 'LOADING', amountPerUnit: 20, unit: 'QUINTAL' },
      ],
    });
  }

  console.log('Phase 2 seed completed successfully.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
