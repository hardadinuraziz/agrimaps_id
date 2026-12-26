import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AddOnMarketplaceService } from './addon-marketplace.service.js';
import type { PurchaseMarketplaceAddOnInput } from './addon-marketplace.service.js';

const DAY = 24 * 60 * 60 * 1000;

function makeMockPrisma(): any {
  return {
    subscriptionAddOn: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    addOn: { findMany: vi.fn(), findUnique: vi.fn() },
    subscription: { findUnique: vi.fn() },
  } as any;
}

function makeMockPricing(): any {
  return {
    listAddOns: vi.fn(),
    getAddOn: vi.fn(),
    getPublicCatalog: vi.fn(),
  } as any;
}

function makeMockSubscriptionService(): any {
  return {
    getSubscription: vi.fn(),
    purchaseAddOn: vi.fn(),
    cancelAddOn: vi.fn(),
    listAddOns: vi.fn(),
  } as any;
}

function makeMockEntitlements(): any {
  return {
    checkEntitlements: vi.fn(),
    resolveAccessMode: vi.fn(),
    getActiveAddOnEntitlements: vi.fn(),
  } as any;
}

function makeMockOrgAccess(): any {
  return { requireMembership: vi.fn(), requireRole: vi.fn() } as any;
}

function baseAddOn(overrides: Record<string, unknown> = {}) {
  return {
    id: 'addon_1',
    key: 'ai_credits',
    name: 'AI Credits (1,000)',
    description: 'Additional AI credits',
    amount: 1_500_000,
    currency: 'IDR',
    billingType: 'ONE_TIME',
    interval: null,
    maxQuantity: null,
    isActive: true,
    createdAt: new Date(),
    ...overrides,
  } as any;
}

function baseSubscription(overrides: Record<string, unknown> = {}) {
  const now = Date.now();
  return {
    id: 'sub_1',
    userId: 'user_1',
    organizationId: null,
    plan: 'PRO',
    status: 'ACTIVE',
    amount: 10_000,
    currency: 'IDR',
    interval: 'MONTHLY',
    autoRenew: true,
    cancelAtPeriodEnd: false,
    currentPeriodStart: new Date(now - 15 * DAY),
    currentPeriodEnd: new Date(now + 15 * DAY),
    ...overrides,
  } as any;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('AddOnMarketplaceService - catalog', () => {
  let prisma: any;
  let pricing: any;
  let subscriptionService: any;
  let entitlements: any;
  let orgAccess: any;
  let service: AddOnMarketplaceService;

  beforeEach(() => {
    prisma = makeMockPrisma();
    pricing = makeMockPricing();
    subscriptionService = makeMockSubscriptionService();
    entitlements = makeMockEntitlements();
    orgAccess = makeMockOrgAccess();
    service = new AddOnMarketplaceService(
      prisma,
      pricing,
      subscriptionService,
      entitlements,
      orgAccess,
    );
  });

  it('listMarketplaceAddOns: returns categorized add-ons from the public catalog', async () => {
    const addOns = [baseAddOn(), baseAddOn({ key: 'additional_farms' })];
    (pricing.getPublicCatalog as any).mockResolvedValue({
      plans: [],
      features: [],
      addOns,
    });

    const result = await service.listMarketplaceAddOns();

    expect(result.addOns).toHaveLength(2);
    expect(result.addOns[0].billingTypeCategory).toBe('ONE_TIME');
    expect(result.addOns[1].category).toBe('CAPACITY');
    expect(Array.isArray(result.byCategory.CAPACITY)).toBe(true);
    expect(result.categories).toContain('CAPACITY');
  });

  it('getMarketplaceAddOn: returns add-on detail with category and billing type', async () => {
    const addOn = baseAddOn({ billingType: 'RECURRING', interval: 'YEARLY' });
    (pricing.getAddOn as any).mockResolvedValue(addOn);

    const result = await service.getMarketplaceAddOn('addon_1');

    expect(result.id).toBe('addon_1');
    expect(result.billingTypeCategory).toBe('RECURRING_ANNUAL');
    expect(pricing.getAddOn).toHaveBeenCalledWith('addon_1');
  });
});

describe('AddOnMarketplaceService - purchase flow', () => {
  let prisma: any;
  let pricing: any;
  let subscriptionService: any;
  let entitlements: any;
  let orgAccess: any;
  let service: AddOnMarketplaceService;

  beforeEach(() => {
    prisma = makeMockPrisma();
    pricing = makeMockPricing();
    subscriptionService = makeMockSubscriptionService();
    entitlements = makeMockEntitlements();
    orgAccess = makeMockOrgAccess();
    service = new AddOnMarketplaceService(
      prisma,
      pricing,
      subscriptionService,
      entitlements,
      orgAccess,
    );
    (pricing.listAddOns as any).mockResolvedValue([baseAddOn()]);
    (subscriptionService.getSubscription as any).mockResolvedValue(
      baseSubscription(),
    );
    (subscriptionService.purchaseAddOn as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'sa_1', ...args }),
    );
  });

  const input: PurchaseMarketplaceAddOnInput = { addOnKey: 'ai_credits' };

  it('purchaseMarketplaceAddOn: verifies scope, activates entitlement and records billing', async () => {
    (subscriptionService.listAddOns as any).mockResolvedValue([]);

    const result = await service.purchaseMarketplaceAddOn('user_1', input);

    expect(result.purchased).toBe(true);
    expect(result.chargeAmountMinor).toBe(1_500_000);
    expect(result.currency).toBe('IDR');
    expect(result.entitlementActivated).toBe(true);
    expect(subscriptionService.purchaseAddOn).toHaveBeenCalledWith({
      subscriptionId: 'sub_1',
      addOnKey: 'ai_credits',
      quantity: 1,
      actorId: 'user_1',
    });
  });

  it('purchaseMarketplaceAddOn: quantity multiplies the charge', async () => {
    (subscriptionService.listAddOns as any).mockResolvedValue([]);

    const result = await service.purchaseMarketplaceAddOn('user_1', {
      ...input,
      quantity: 3,
    });

    expect(result.chargeAmountMinor).toBe(4_500_000);
    expect(subscriptionService.purchaseAddOn).toHaveBeenCalledWith(
      expect.objectContaining({ quantity: 3 }),
    );
  });

  it('purchaseMarketplaceAddOn: rejects invalid quantity', async () => {
    await expect(
      service.purchaseMarketplaceAddOn('user_1', { ...input, quantity: 0 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('purchaseMarketplaceAddOn: rejects when no subscription exists', async () => {
    (subscriptionService.getSubscription as any).mockResolvedValue(null);
    await expect(
      service.purchaseMarketplaceAddOn('user_1', input),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('purchaseMarketplaceAddOn: rejects when subscription is not purchasable', async () => {
    (subscriptionService.getSubscription as any).mockResolvedValue(
      baseSubscription({ status: 'EXPIRED' }),
    );
    await expect(
      service.purchaseMarketplaceAddOn('user_1', input),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('purchaseMarketplaceAddOn: rejects an inactive add-on', async () => {
    (pricing.listAddOns as any).mockResolvedValue([
      baseAddOn({ isActive: false }),
    ]);
    await expect(
      service.purchaseMarketplaceAddOn('user_1', input),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('purchaseMarketplaceAddOn: is idempotent — duplicate purchase returns existing entitlement', async () => {
    const existing = { id: 'sa_existing', addOnId: 'addon_1', status: 'ACTIVE' };
    (subscriptionService.listAddOns as any).mockResolvedValue([existing]);

    const result = await service.purchaseMarketplaceAddOn('user_1', input);

    expect(result.purchased).toBe(false);
    expect(result.reason).toBe('Already entitled to this add-on.');
    expect(subscriptionService.purchaseAddOn).not.toHaveBeenCalled();
  });

  it('purchaseMarketplaceAddOn: requires organization membership for org-scoped purchases', async () => {
    (orgAccess.requireMembership as any).mockRejectedValue(
      new NotFoundException('Organization not found.'),
    );
    await expect(
      service.purchaseMarketplaceAddOn('user_1', {
        ...input,
        organizationId: 'org_a',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(orgAccess.requireMembership).toHaveBeenCalledWith('org_a', 'user_1');
  });
});

describe('AddOnMarketplaceService - my add-ons & cancellation', () => {
  let prisma: any;
  let pricing: any;
  let subscriptionService: any;
  let entitlements: any;
  let orgAccess: any;
  let service: AddOnMarketplaceService;

  beforeEach(() => {
    prisma = makeMockPrisma();
    pricing = makeMockPricing();
    subscriptionService = makeMockSubscriptionService();
    entitlements = makeMockEntitlements();
    orgAccess = makeMockOrgAccess();
    service = new AddOnMarketplaceService(
      prisma,
      pricing,
      subscriptionService,
      entitlements,
      orgAccess,
    );
    (pricing.listAddOns as any).mockResolvedValue([baseAddOn()]);
    (subscriptionService.getSubscription as any).mockResolvedValue(
      baseSubscription(),
    );
  });

  it('listMyAddOns: maps owned add-ons with category and billing type', async () => {
    const owned = [
      { id: 'sa_1', addOnId: 'addon_1', quantity: 2, amountMinor: 3_000_000, currency: 'IDR', status: 'ACTIVE', createdAt: new Date() },
    ];
    (subscriptionService.listAddOns as any).mockResolvedValue(owned);

    const result = await service.listMyAddOns('user_1');

    expect(result).toHaveLength(1);
    expect(result[0].addOnKey).toBe('ai_credits');
    expect(result[0].quantity).toBe(2);
    expect(result[0].status).toBe('ACTIVE');
    expect(result[0].billingTypeCategory).toBe('ONE_TIME');
  });

  it('listMyAddOns: returns empty when there is no subscription', async () => {
    (subscriptionService.getSubscription as any).mockResolvedValue(null);
    const result = await service.listMyAddOns('user_1');
    expect(result).toEqual([]);
  });

  it('cancelMyAddOn: delegates to the subscription service', async () => {
    (subscriptionService.cancelAddOn as any).mockResolvedValue({
      id: 'sa_1',
      status: 'CANCELLED',
    });
    const result = await service.cancelMyAddOn('sa_1', 'user_1');
    expect(result.status).toBe('CANCELLED');
    expect(subscriptionService.cancelAddOn).toHaveBeenCalledWith(
      'sa_1',
      'user_1',
    );
  });
});

describe('AddOnMarketplaceService - usage status & renewal', () => {
  let pricing: any;
  let subscriptionService: any;
  let entitlements: any;
  let service: AddOnMarketplaceService;

  beforeEach(() => {
    pricing = makeMockPricing();
    subscriptionService = makeMockSubscriptionService();
    entitlements = makeMockEntitlements();
    service = new AddOnMarketplaceService(
      {} as any,
      pricing,
      subscriptionService,
      entitlements,
      {} as any,
    );
  });

  it('getUsageStatus: returns entitlements and access mode', async () => {
    (entitlements.checkEntitlements as any).mockResolvedValue({
      plan: 'PRO',
      status: 'ACTIVE',
      entitlements: [{ key: 'farms.max_count', allowed: true, limit: 25 }],
      allAllowed: true,
    });
    (entitlements.resolveAccessMode as any).mockResolvedValue('FULL');

    const result = await service.getUsageStatus('user_1');

    expect(result.accessMode).toBe('FULL');
    expect(result.allAllowed).toBe(true);
    expect(result.plan).toBe('PRO');
  });

  it('getRenewalInfo: returns subscription renewal info and active add-ons', async () => {
    (subscriptionService.getSubscription as any).mockResolvedValue(
      baseSubscription(),
    );
    (service as any).listMyAddOns = vi.fn().mockResolvedValue([
      { status: 'ACTIVE', addOnKey: 'ai_credits' },
    ]);

    const result = await service.getRenewalInfo('user_1');

    expect(result.hasSubscription).toBe(true);
    expect(result.subscriptionId).toBe('sub_1');
    expect(result.nextBillingDate).toBeDefined();
    expect(result.activeAddOns).toHaveLength(1);
  });

  it('getRenewalInfo: returns hasSubscription false when none', async () => {
    (subscriptionService.getSubscription as any).mockResolvedValue(null);
    const result = await service.getRenewalInfo('user_1');
    expect(result.hasSubscription).toBe(false);
  });
});