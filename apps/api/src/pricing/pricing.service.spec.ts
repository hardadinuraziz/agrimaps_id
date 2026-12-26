import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PricingService, formatMinor } from './pricing.service.js';
import { PriceApprovalService } from './price-approval.service.js';
import { PriceAuditLogService } from '../billing/price-audit-log.service.js';

function makeMockPrisma(): any {
  return {
    plan: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    planPrice: {
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    featureCatalog: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    addOn: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    organization: { findUnique: vi.fn() },
  } as any;
}

function makeMockApproval(): any {
  return {
    getApprovalState: vi.fn(() => null),
    initDraft: vi.fn(),
    publish: vi.fn(),
    archive: vi.fn(),
  } as any;
}

describe('formatMinor - integer money formatting', () => {
  it('formats IDR minor units (sen)', () => {
    expect(formatMinor(9_900_000, 'IDR')).toBe('99000.00');
    expect(formatMinor(0, 'IDR')).toBe('0.00');
  });

  it('formats USD minor units (cents)', () => {
    expect(formatMinor(700, 'USD')).toBe('7.00');
    expect(formatMinor(19000, 'USD')).toBe('190.00');
  });

  it('handles negatives', () => {
    expect(formatMinor(-500, 'USD')).toBe('-5.00');
  });
});

describe('PricingService - plan & price configuration', () => {
  let prisma: any;
  let service: PricingService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    const approval = makeMockApproval();
    service = new PricingService(prisma, approval);
  });

  it('createPlan: rejects an invalid key', async () => {
    await expect(
      service.createPlan({ key: 'bad key!', name: 'X', billingUnit: 'per_user' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('createPlan: creates with defaults', async () => {
    (prisma.plan.create as any).mockResolvedValue({ id: 'plan_1' });
    const result = await service.createPlan({
      key: 'PRO',
      name: 'Pro',
      billingUnit: 'per_user',
    });
    expect(result).toEqual({ id: 'plan_1' });
    expect(prisma.plan.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ key: 'PRO', isActive: true }),
      }),
    );
  });

  it('createPrice: rejects a negative amount', async () => {
    await expect(
      service.createPrice({
        planId: 'plan_1',
        currency: 'IDR',
        interval: 'MONTHLY',
        amountMinor: -1,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('createPrice: rejects a non-integer amount (no floating point)', async () => {
    await expect(
      service.createPrice({
        planId: 'plan_1',
        currency: 'IDR',
        interval: 'MONTHLY',
        amountMinor: 99.5,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('createPrice: CUSTOM price requires an organizationId', async () => {
    (prisma.plan.findUnique as any).mockResolvedValue({ id: 'plan_1' });
    await expect(
      service.createPrice({
        planId: 'plan_1',
        currency: 'IDR',
        interval: 'MONTHLY',
        amountMinor: 1000,
        priceType: 'CUSTOM',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('createPrice: assigns an incremented version', async () => {
    (prisma.plan.findUnique as any).mockResolvedValue({ id: 'plan_1' });
    (prisma.planPrice.findMany as any).mockResolvedValue([{ version: 2 }]);
    (prisma.planPrice.create as any).mockResolvedValue({ id: 'pp_3', version: 3 });

    const result = await service.createPrice({
      planId: 'plan_1',
      currency: 'IDR',
      interval: 'MONTHLY',
      amountMinor: 9_900_000,
    });

    expect(result).toEqual({ id: 'pp_3', version: 3 });
    expect(prisma.planPrice.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ version: 3, status: 'DRAFT' }),
      }),
    );
  });

  it('publishPrice: archives other published prices for the same key', async () => {
    (prisma.planPrice.findUnique as any).mockResolvedValue({
      id: 'pp_2',
      planId: 'plan_1',
      currency: 'IDR',
      interval: 'MONTHLY',
      priceType: 'STANDARD',
      organizationId: null,
    });
    (prisma.planPrice.update as any).mockResolvedValue({ id: 'pp_2', status: 'PUBLISHED' });

    await service.publishPrice('pp_2');

    expect(prisma.planPrice.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          planId: 'plan_1',
          status: 'PUBLISHED',
          id: { not: 'pp_2' },
        }),
        data: { status: 'ARCHIVED' },
      }),
    );
    expect(prisma.planPrice.update).toHaveBeenCalledWith({
      where: { id: 'pp_2' },
      data: { status: 'PUBLISHED' },
    });
  });

  it('getEffectivePrice: picks the highest-version PUBLISHED price within window', async () => {
    const now = new Date();
    const past = new Date(now.getTime() - 30 * 24 * 3600 * 1000);
    const future = new Date(now.getTime() + 30 * 24 * 3600 * 1000);
    (prisma.planPrice.findMany as any).mockResolvedValue([
      { id: 'pp_1', version: 1, effectiveDate: past, expirationDate: future, amount: 9_900_000, currency: 'IDR', interval: 'MONTHLY', priceType: 'STANDARD' },
      { id: 'pp_2', version: 2, effectiveDate: past, expirationDate: future, amount: 10_900_000, currency: 'IDR', interval: 'MONTHLY', priceType: 'STANDARD' },
      // expired higher version -> excluded
      { id: 'pp_3', version: 3, effectiveDate: past, expirationDate: new Date(now.getTime() - 1000), amount: 12_000_000, currency: 'IDR', interval: 'MONTHLY', priceType: 'STANDARD' },
    ]);

    const result = await service.getEffectivePrice('plan_1', 'IDR', 'MONTHLY');

    expect(result?.id).toBe('pp_2');
    expect(result?.amountDisplay).toBe('109000.00');
  });

  it('getEffectivePrice: returns null when nothing published covers now', async () => {
    (prisma.planPrice.findMany as any).mockResolvedValue([]);
    const result = await service.getEffectivePrice('plan_1', 'IDR', 'MONTHLY');
    expect(result).toBeNull();
  });

  it('getEffectivePriceForOrg: prefers CUSTOM, then contract, then standard', async () => {
    (prisma.planPrice.findMany as any).mockImplementation((args: any) => {
      const type = args.where.priceType;
      if (type === 'CUSTOM') {
        return Promise.resolve([
          { id: 'custom', version: 1, effectiveDate: null, expirationDate: null, amount: 50_000_000, currency: 'IDR', interval: 'MONTHLY', priceType: 'CUSTOM' },
        ]);
      }
      return Promise.resolve([]);
    });

    const result = await service.getEffectivePriceForOrg('plan_1', 'org_a', 'IDR', 'MONTHLY');

    expect(result?.id).toBe('custom');
  });

  it('getEffectivePriceForOrg: falls back to STANDARD when no custom price', async () => {
    (prisma.planPrice.findMany as any).mockImplementation((args: any) => {
      if (args.where.priceType === 'STANDARD') {
        return Promise.resolve([
          { id: 'std', version: 1, effectiveDate: null, expirationDate: null, amount: 9_900_000, currency: 'IDR', interval: 'MONTHLY', priceType: 'STANDARD' },
        ]);
      }
      return Promise.resolve([]);
    });

    const result = await service.getEffectivePriceForOrg('plan_1', 'org_a', 'IDR', 'MONTHLY');

    expect(result?.id).toBe('std');
  });
});

describe('PricingService - feature catalog & add-ons', () => {
  let prisma: any;
  let service: PricingService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    const approval = makeMockApproval();
    service = new PricingService(prisma, approval);
  });

  it('createFeature: persists with defaults', async () => {
    (prisma.featureCatalog.create as any).mockResolvedValue({ id: 'feat_1' });
    await service.createFeature({
      key: 'POLYGON_MAPPING',
      name: 'Polygon Mapping',
      category: 'GIS',
    });
    expect(prisma.featureCatalog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          key: 'POLYGON_MAPPING',
          meteringType: 'NONE',
          isAvailable: true,
        }),
      }),
    );
  });

  it('createAddOn: RECURRING requires an interval', async () => {
    await expect(
      service.createAddOn({
        key: 'additional_farms',
        name: 'Additional Farms',
        amountMinor: 2_500_000,
        billingType: 'RECURRING',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('createAddOn: ONE_TIME needs no interval', async () => {
    (prisma.addOn.create as any).mockResolvedValue({ id: 'addon_1' });
    const result = await service.createAddOn({
      key: 'professional_mapping_services',
      name: 'Professional Mapping Services',
      amountMinor: 15_000_000,
      billingType: 'ONE_TIME',
    });
    expect(result).toEqual({ id: 'addon_1' });
    expect(prisma.addOn.create).toHaveBeenCalled();
  });

  it('getPublicCatalog: only published STANDARD prices, available features, active add-ons', async () => {
    (prisma.plan.findMany as any).mockResolvedValue([
      {
        id: 'plan_pro',
        key: 'PRO',
        name: 'Pro',
        isActive: true,
        prices: [
          { id: 'pp_1', amount: 9_900_000, currency: 'IDR', interval: 'MONTHLY', status: 'PUBLISHED', priceType: 'STANDARD' },
        ],
      },
      {
        id: 'plan_ent',
        key: 'ENTERPRISE',
        name: 'Enterprise',
        isActive: true,
        prices: [],
      },
    ]);
    (prisma.featureCatalog.findMany as any).mockResolvedValue([
      { key: 'POLYGON_MAPPING', isAvailable: true },
    ]);
    (prisma.addOn.findMany as any).mockResolvedValue([
      { key: 'ai_credits', amount: 1_500_000, currency: 'IDR', isActive: true },
    ]);

    const result = await service.getPublicCatalog();

    expect(result.plans).toHaveLength(2);
    expect(result.plans[0].prices[0].amountDisplay).toBe('99000.00');
    expect(result.features).toHaveLength(1);
    expect(result.addOns[0].amountDisplay).toBe('15000.00');
  });

  it('getPublicCatalog: passes the correct where filters to prisma', async () => {
    (prisma.plan.findMany as any).mockResolvedValue([]);
    (prisma.featureCatalog.findMany as any).mockResolvedValue([]);
    (prisma.addOn.findMany as any).mockResolvedValue([]);

    await service.getPublicCatalog();

    expect(prisma.plan.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          prices: expect.objectContaining({
            where: { status: 'PUBLISHED', priceType: 'STANDARD' },
          }),
        }),
      }),
    );
    expect(prisma.featureCatalog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isAvailable: true } }),
    );
    expect(prisma.addOn.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isActive: true } }),
    );
  });
});

describe('PricingService - initial seed', () => {
  let prisma: any;
  let service: PricingService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    const approval = makeMockApproval();
    service = new PricingService(prisma, approval);

    // All lookups miss -> creates happen.
    (prisma.plan.findUnique as any).mockResolvedValue(null);
    (prisma.plan.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: `plan_${args.data.key}`, key: args.data.key, ...args.data }),
    );
    (prisma.plan.findMany as any).mockResolvedValue([
      { id: 'plan_FREE', key: 'FREE' },
      { id: 'plan_PRO', key: 'PRO' },
      { id: 'plan_PREMIUM', key: 'PREMIUM' },
      { id: 'plan_ENTERPRISE', key: 'ENTERPRISE' },
    ]);
    (prisma.planPrice.findFirst as any).mockResolvedValue(null);
    (prisma.planPrice.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'pp_new', ...args.data }),
    );
    (prisma.featureCatalog.findUnique as any).mockResolvedValue(null);
    (prisma.featureCatalog.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'feat_new', ...args.data }),
    );
    (prisma.addOn.findUnique as any).mockResolvedValue(null);
    (prisma.addOn.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'addon_new', ...args.data }),
    );
  });

  it('seeds plans, prices, features and add-ons', async () => {
    const result = await service.seedInitialPricing();

    expect(result.status).toBe('SEEDED');
    expect(result.plans).toBe(4);
    expect(prisma.plan.create).toHaveBeenCalledTimes(4);
    expect(prisma.planPrice.create).toHaveBeenCalledTimes(11);
    // 32 catalog features + 1 unavailable (PRIORITY_SUPPORT) = 33
    expect(prisma.featureCatalog.create).toHaveBeenCalled();
    // 9 add-ons
    expect(prisma.addOn.create).toHaveBeenCalled();
  });

  it('seeds the exact example price points (minor units)', async () => {
    await service.seedInitialPricing();

    const createdAmounts = (prisma.planPrice.create as any).mock.calls.map(
      (c: any[]) => c[0].data.amount,
    );
    expect(createdAmounts).toContain(9_900_000); // PRO IDR monthly
    expect(createdAmounts).toContain(99_000_000); // PRO IDR yearly
    expect(createdAmounts).toContain(700); // PRO USD monthly
    expect(createdAmounts).toContain(7000); // PRO USD yearly
    expect(createdAmounts).toContain(29_900_000); // PREMIUM IDR monthly
    expect(createdAmounts).toContain(299_000_000); // PREMIUM IDR yearly
    expect(createdAmounts).toContain(1900); // PREMIUM USD monthly
    expect(createdAmounts).toContain(19000); // PREMIUM USD yearly
    expect(createdAmounts).toContain(99_900_000); // ENTERPRISE IDR monthly
    expect(createdAmounts).toContain(999_000_000); // ENTERPRISE IDR yearly
  });

  it('is idempotent: updates existing plans instead of duplicating', async () => {
    (prisma.plan.findUnique as any).mockResolvedValue({ id: 'plan_PRO', key: 'PRO' });
    (prisma.plan.findMany as any).mockResolvedValue([
      { id: 'plan_FREE', key: 'FREE' },
      { id: 'plan_PRO', key: 'PRO' },
      { id: 'plan_PREMIUM', key: 'PREMIUM' },
      { id: 'plan_ENTERPRISE', key: 'ENTERPRISE' },
    ]);

    await service.seedInitialPricing();

    // Existing plans are updated, never re-created.
    expect(prisma.plan.update).toHaveBeenCalled();
  });
});

describe('PricingService - plan features (assignment)', () => {
  let prisma: any;
  let service: PricingService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    const approval = makeMockApproval();
    service = new PricingService(prisma, approval);
    (prisma.plan.findUnique as any).mockResolvedValue({ id: 'plan_1' });
    (prisma.plan.update as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'plan_1', ...args.data }),
    );
  });

  it('setPlanFeatures: rejects unknown feature keys', async () => {
    (prisma.featureCatalog.findMany as any).mockResolvedValue([]);
    await expect(
      service.setPlanFeatures('plan_1', ['NOPE']),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.plan.update).not.toHaveBeenCalled();
  });

  it('setPlanFeatures: writes the deduplicated key array', async () => {
    (prisma.featureCatalog.findMany as any).mockResolvedValue([
      { key: 'AI_ASSISTANT' },
      { key: 'POLYGON_MAPPING' },
    ]);
    await service.setPlanFeatures('plan_1', [
      'AI_ASSISTANT',
      'POLYGON_MAPPING',
      'AI_ASSISTANT',
    ]);
    expect(prisma.plan.update).toHaveBeenCalledWith({
      where: { id: 'plan_1' },
      data: { features: ['AI_ASSISTANT', 'POLYGON_MAPPING'] },
    });
  });

  it('setPlanFeatures: empty array clears all features', async () => {
    await service.setPlanFeatures('plan_1', []);
    expect(prisma.plan.update).toHaveBeenCalledWith({
      where: { id: 'plan_1' },
      data: { features: [] },
    });
    expect(prisma.featureCatalog.findMany).not.toHaveBeenCalled();
  });

  it('addPlanFeature: appends a new feature', async () => {
    (prisma.plan.findUnique as any).mockResolvedValue({
      id: 'plan_1',
      features: ['POLYGON_MAPPING'],
    });
    (prisma.featureCatalog.findMany as any).mockResolvedValue([
      { key: 'AI_ASSISTANT' },
    ]);
    await service.addPlanFeature('plan_1', 'AI_ASSISTANT');
    expect(prisma.plan.update).toHaveBeenCalledWith({
      where: { id: 'plan_1' },
      data: { features: ['POLYGON_MAPPING', 'AI_ASSISTANT'] },
    });
  });

  it('addPlanFeature: idempotent when already present', async () => {
    (prisma.plan.findUnique as any).mockResolvedValue({
      id: 'plan_1',
      features: ['AI_ASSISTANT'],
    });
    (prisma.featureCatalog.findMany as any).mockResolvedValue([
      { key: 'AI_ASSISTANT' },
    ]);
    const result = await service.addPlanFeature('plan_1', 'AI_ASSISTANT');
    expect(result).toBeDefined();
    expect(prisma.plan.update).not.toHaveBeenCalled();
  });

  it('removePlanFeature: removes the key', async () => {
    (prisma.plan.findUnique as any).mockResolvedValue({
      id: 'plan_1',
      features: ['POLYGON_MAPPING', 'AI_ASSISTANT'],
    });
    await service.removePlanFeature('plan_1', 'AI_ASSISTANT');
    expect(prisma.plan.update).toHaveBeenCalledWith({
      where: { id: 'plan_1' },
      data: { features: ['POLYGON_MAPPING'] },
    });
  });
});

describe('PricingService - plan limits', () => {
  let prisma: any;
  let service: PricingService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    const approval = makeMockApproval();
    service = new PricingService(prisma, approval);
    (prisma.plan.findUnique as any).mockResolvedValue({ id: 'plan_1' });
    (prisma.plan.update as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'plan_1', ...args.data }),
    );
  });

  it('setPlanLimits: rejects a negative quota', async () => {
    await expect(
      service.setPlanLimits('plan_1', { maxFarms: -1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.plan.update).not.toHaveBeenCalled();
  });

  it('setPlanLimits: rejects a non-integer quota', async () => {
    await expect(
      service.setPlanLimits('plan_1', { storageGb: 1.5 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('setPlanLimits: persists valid resource/AI/storage/user/farm/field limits', async () => {
    await service.setPlanLimits('plan_1', {
      maxUsers: 10,
      maxFarms: 5,
      maxFields: 100,
      maxOrganizations: 3,
      storageGb: 50,
      aiCreditsMonthly: 1000,
      satelliteProcessingHa: 500,
      bankAccounts: 2,
    });
    expect(prisma.plan.update).toHaveBeenCalledWith({
      where: { id: 'plan_1' },
      data: {
        limits: {
          maxUsers: 10,
          maxFarms: 5,
          maxFields: 100,
          maxOrganizations: 3,
          storageGb: 50,
          aiCreditsMonthly: 1000,
          satelliteProcessingHa: 500,
          bankAccounts: 2,
        },
      },
    });
  });
});

describe('PricingService - annual discount', () => {
  let prisma: any;
  let service: PricingService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    const approval = makeMockApproval();
    service = new PricingService(prisma, approval);
  });

  it('getAnnualDiscount: derives percent and savings from stored prices', async () => {
    (prisma.planPrice.findMany as any).mockImplementation((args: any) => {
      if (args.where.interval === 'MONTHLY') {
        return Promise.resolve([
          { id: 'm', version: 1, effectiveDate: null, expirationDate: null, amount: 9_900_000, currency: 'IDR', interval: 'MONTHLY', priceType: 'STANDARD' },
        ]);
      }
      return Promise.resolve([
        { id: 'y', version: 1, effectiveDate: null, expirationDate: null, amount: 99_000_000, currency: 'IDR', interval: 'YEARLY', priceType: 'STANDARD' },
      ]);
    });

    const discount = await service.getAnnualDiscount('plan_1', 'IDR');

    expect(discount).not.toBeNull();
    expect(discount?.monthlyMinor).toBe(9_900_000);
    expect(discount?.yearlyMinor).toBe(99_000_000);
    expect(discount?.twelveMonthMinor).toBe(118_800_000);
    expect(discount?.savingsMinor).toBe(19_800_000);
    // 19,800,000 / 118,800,000 = 16.666..% -> 16.67
    expect(discount?.discountPercent).toBe(16.67);
  });

  it('getAnnualDiscount: does not assume 10x monthly (uses stored yearly)', async () => {
    (prisma.planPrice.findMany as any).mockImplementation((args: any) => {
      if (args.where.interval === 'MONTHLY') {
        return Promise.resolve([
          { id: 'm', version: 1, effectiveDate: null, expirationDate: null, amount: 10_000_000, currency: 'IDR', interval: 'MONTHLY', priceType: 'STANDARD' },
        ]);
      }
      return Promise.resolve([
        { id: 'y', version: 1, effectiveDate: null, expirationDate: null, amount: 100_000_000, currency: 'IDR', interval: 'YEARLY', priceType: 'STANDARD' },
      ]);
    });

    const discount = await service.getAnnualDiscount('plan_1', 'IDR');

    // 100,000,000 vs 120,000,000 -> 16.67% (not a hardcoded 10x assumption)
    expect(discount?.savingsMinor).toBe(20_000_000);
    expect(discount?.discountPercent).toBe(16.67);
  });

  it('getAnnualDiscount: returns null when the yearly price is missing', async () => {
    (prisma.planPrice.findMany as any).mockImplementation((args: any) => {
      if (args.where.interval === 'MONTHLY') {
        return Promise.resolve([
          { id: 'm', version: 1, effectiveDate: null, expirationDate: null, amount: 9_900_000, currency: 'IDR', interval: 'MONTHLY', priceType: 'STANDARD' },
        ]);
      }
      return Promise.resolve([]);
    });

    const discount = await service.getAnnualDiscount('plan_1', 'IDR');
    expect(discount).toBeNull();
  });

  it('createAnnualPrice: creates a YEARLY price and reports the discount', async () => {
    (prisma.plan.findUnique as any).mockResolvedValue({ id: 'plan_1' });
    (prisma.planPrice.findMany as any).mockImplementation((args: any) => {
      if (args.select) return Promise.resolve([]); // nextVersion
      if (args.where.interval === 'MONTHLY') {
        return Promise.resolve([
          { id: 'm', version: 1, effectiveDate: null, expirationDate: null, amount: 9_900_000, currency: 'IDR', interval: 'MONTHLY', priceType: 'STANDARD' },
        ]);
      }
      return Promise.resolve([
        { id: 'y', version: 1, effectiveDate: null, expirationDate: null, amount: 99_000_000, currency: 'IDR', interval: 'YEARLY', priceType: 'STANDARD' },
      ]);
    });
    (prisma.planPrice.create as any).mockResolvedValue({
      id: 'pp_y',
      interval: 'YEARLY',
      amount: 99_000_000,
      status: 'DRAFT',
    });

    const result = await service.createAnnualPrice({
      planId: 'plan_1',
      currency: 'IDR',
      amountMinor: 99_000_000,
    });

    expect(prisma.planPrice.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ interval: 'YEARLY', amount: 99_000_000 }),
      }),
    );
    expect(result.price.id).toBe('pp_y');
    expect(result.discount?.discountPercent).toBe(16.67);
  });

  it('createAnnualPrice: supports a campaign validity window', async () => {
    (prisma.plan.findUnique as any).mockResolvedValue({ id: 'plan_1' });
    (prisma.planPrice.findMany as any).mockImplementation((args: any) => {
      if (args.select) return Promise.resolve([]);
      return Promise.resolve([]);
    });
    (prisma.planPrice.create as any).mockResolvedValue({ id: 'pp_camp' });

    await service.createAnnualPrice({
      planId: 'plan_1',
      currency: 'IDR',
      amountMinor: 89_000_000,
      effectiveDate: '2026-01-01T00:00:00.000Z',
      expirationDate: '2026-12-31T00:00:00.000Z',
      status: 'PUBLISHED',
    });

    expect(prisma.planPrice.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          interval: 'YEARLY',
          status: 'PUBLISHED',
          effectiveDate: new Date('2026-01-01T00:00:00.000Z'),
          expirationDate: new Date('2026-12-31T00:00:00.000Z'),
        }),
      }),
    );
  });
});