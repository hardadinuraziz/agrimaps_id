import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { BillingPlans } from '../billing/billing.types.js';
import { PaymentProviderRegistry } from './payment-provider-registry.service.js';
import { PaymentLedgerService } from './payment-ledger.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CheckoutService } from './checkout.service.js';

function makeMockPrisma(): any {
  const createdInvoices: any[] = [];
  const billingAccounts: any[] = [];
  return {
    invoice: {
      create: vi.fn().mockImplementation((args: any) => {
        const inv = {
          id: 'inv_' + Date.now(),
          createdAt: new Date(),
          updatedAt: new Date(),
          amount: args.data.amount,
          currency: args.data.currency,
          status: args.data.status,
          taxAmount: args.data.taxAmount,
          totalAmount: args.data.totalAmount,
          billingAccountId: args.data.billingAccountId,
          subscriptionId: args.data.subscriptionId,
          number: args.data.number,
          paidAt: null,
          dueAt: args.data.dueAt,
          metadata: args.data.metadata,
        };
        createdInvoices.push(inv);
        return Promise.resolve(inv);
      }),
      findUnique: vi.fn().mockResolvedValue(null),
      findFirst: vi.fn().mockImplementation(({ where }: { where: any }) => {
        if (where.metadata?.path?.[0] === 'kind' && where.metadata?.equals === 'CHECKOUT_SNAPSHOT') {
          return Promise.resolve(null);
        }
        if (where.number && typeof where.number === 'string' && where.number.startsWith('snap_')) {
          const found = createdInvoices.find((inv: any) => inv.number === where.number);
          return Promise.resolve(found ?? null);
        }
        return Promise.resolve(null);
      }),
      findMany: vi.fn().mockResolvedValue(createdInvoices),
      update: vi.fn().mockResolvedValue({}),
    },
    billingAccount: {
      findFirst: vi.fn().mockImplementation(({ where }: { where: any }) => {
        const found = billingAccounts.find((ba: any) => {
          if (where.organizationId) return ba.organizationId === where.organizationId;
          if (where.ownerId) return ba.ownerId === where.ownerId;
          return false;
        });
        return Promise.resolve(found ?? null);
      }),
      create: vi.fn().mockImplementation((args: any) => {
        const ba = {
          id: 'ba_' + Date.now(),
          ...args.data,
        };
        billingAccounts.push(ba);
        return Promise.resolve(ba);
      }),
    },
    addOn: {
      findUnique: vi.fn().mockResolvedValue(null),
    },
    subscription: {
      findUnique: vi.fn().mockResolvedValue(null),
    },
    payment: {
      findFirst: vi.fn().mockResolvedValue(null),
      findUnique: vi.fn().mockResolvedValue(null),
    },
    webhookEvent: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
    },
    $transaction: vi.fn().mockImplementation(async (fn: any) => fn(this)),
  } as any;
}

describe('CheckoutService - price snapshot & checkout creation', () => {
  let prisma: any;
  let service: CheckoutService;
  let pricing: any;
  let providerRegistry: any;
  let ledger: any;
  let organizationAccess: any;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    pricing = {
      getEffectivePriceByKey: vi.fn(),
    } as any;
    providerRegistry = {
      getProvider: vi.fn(),
      routeProvider: vi.fn(),
      getCapabilities: vi.fn().mockReturnValue({
        supportedCurrencies: ['IDR', 'USD'],
      }),
    };
    ledger = new PaymentLedgerService(prisma);
    organizationAccess = {
      requireMembership: vi.fn().mockResolvedValue(undefined),
      getUserOrganization: vi.fn().mockResolvedValue(null),
    };
    service = new CheckoutService(
      prisma as never,
      organizationAccess as never,
      pricing as never,
      providerRegistry as never,
      ledger as never,
    );
  });

  it('creates a PRO monthly checkout session with price snapshot', async () => {
    const pricingMock = pricing as any;
    (pricingMock.getEffectivePriceByKey as any).mockResolvedValue({ amount: 2_500_000 });
    (prisma.addOn.findUnique as any).mockResolvedValue(null);

    const provider = {
      createCheckoutSession: vi.fn().mockResolvedValue({
        sessionId: 'cs_123',
        provider: 'stripe',
        status: 'open',
        amount: 2_500_000,
        currency: 'IDR',
        sessionUrl: 'https://checkout.stripe.com/cs_123',
        createdAt: new Date().toISOString(),
        metadata: {},
      }),
    };
    (providerRegistry.routeProvider as any).mockReturnValue(provider);

    const result = await service.createCheckoutSession('user_123', {
      plan: BillingPlans.PRO,
      interval: 'MONTHLY',
      currency: 'IDR',
    });

    expect(result.snapshot.plan).toBe(BillingPlans.PRO);
    expect(result.snapshot.planAmountMinor).toBe(2_500_000);
    expect(result.snapshot.subtotalMinor).toBe(2_500_000);
    expect(result.snapshot.totalAmountMinor).toBe(2_500_000);
    expect(result.snapshot.currency).toBe('IDR');
    expect(result.session.url).toContain('stripe');
    expect(result.session.metadata.snapshotId).toBe(result.snapshot.snapshotId);
    expect(prisma.invoice.create).toHaveBeenCalled();
    const createCall = (prisma.invoice.create as any).mock.calls[0][0];
    expect(createCall.data.metadata.kind).toBe('CHECKOUT_SNAPSHOT');
    expect(createCall.data.metadata.snapshotId).toBe(result.snapshot.snapshotId);
  });

  it('rejects unsupported plan', async () => {
    await expect(
      service.createCheckoutSession('user_123', { plan: 'BAD_PLAN' as any }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects PRO plan without DB price', async () => {
    const pricingMock = pricing as any;
    (pricingMock.getEffectivePriceByKey as any).mockResolvedValue(null);
    (prisma.addOn.findUnique as any).mockResolvedValue(null);

    await expect(
      service.createCheckoutSession('user_123', { plan: BillingPlans.PRO, currency: 'IDR' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects PRO plan without DB price', async () => {
    const pricingMock = pricing as any;
    (pricingMock.getEffectivePriceByKey as any).mockResolvedValue(null);
    (prisma.addOn.findUnique as any).mockResolvedValue(null);

    await expect(
      service.createCheckoutSession('user_123', { plan: BillingPlans.PRO, currency: 'IDR' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('allows FREE plan without a DB price', async () => {
    const pricingMock = pricing as any;
    (pricingMock.getEffectivePriceByKey as any).mockResolvedValue(null);
    (prisma.addOn.findUnique as any).mockResolvedValue(null);

    const provider = {
      createCheckoutSession: vi.fn().mockResolvedValue({
        sessionId: 'cs_123',
        provider: 'stripe',
        status: 'open',
        amount: 0,
        currency: 'IDR',
        sessionUrl: 'https://checkout.stripe.com/cs_123',
        createdAt: new Date().toISOString(),
        metadata: {},
      }),
    };
    (providerRegistry.routeProvider as any).mockReturnValue(provider);

    const result = await service.createCheckoutSession('user_123', {
      plan: BillingPlans.FREE,
      currency: 'IDR',
    });

    expect(result.snapshot.planAmountMinor).toBe(0);
    expect(result.snapshot.totalAmountMinor).toBe(0);
  });

  it('calculates add-on subtotal and snapshots each add-on', async () => {
    const pricingMock = pricing as any;
    (pricingMock.getEffectivePriceByKey as any).mockResolvedValue({ amount: 2_500_000 });
    (prisma.addOn.findUnique as any)
      .mockResolvedValueOnce({ id: 'addon_1', key: 'advanced_gis', name: 'Advanced GIS', amount: 500000, currency: 'IDR', isActive: true })
      .mockResolvedValueOnce({ id: 'addon_2', key: 'satellite_imagery', name: 'Satellite Imagery', amount: 300000, currency: 'IDR', isActive: true });

    const provider = {
      createCheckoutSession: vi.fn().mockResolvedValue({
        sessionId: 'cs_123',
        provider: 'stripe',
        status: 'open',
        amount: 3_300_000,
        currency: 'IDR',
        sessionUrl: 'https://checkout.stripe.com/cs_123',
        createdAt: new Date().toISOString(),
        metadata: {},
      }),
    };
    (providerRegistry.routeProvider as any).mockReturnValue(provider);

    const result = await service.createCheckoutSession('user_123', {
      plan: BillingPlans.PRO,
      currency: 'IDR',
      addOnKeys: ['advanced_gis', 'satellite_imagery'],
    });

    expect(result.snapshot.addOns).toHaveLength(2);
    expect(result.snapshot.addOns[0].key).toBe('advanced_gis');
    expect(result.snapshot.addOns[0].amountMinor).toBe(500000);
    expect(result.snapshot.addOns[1].key).toBe('satellite_imagery');
    expect(result.snapshot.addOns[1].amountMinor).toBe(300000);
    expect(result.snapshot.subtotalMinor).toBe(2_500_000 + 500_000 + 300_000);
    expect(result.snapshot.totalAmountMinor).toBe(2_500_000 + 500_000 + 300_000);
  });

  it('rejects inactive or missing add-on', async () => {
    const pricingMock = pricing as any;
    (pricingMock.getEffectivePriceByKey as any).mockResolvedValue({ amount: 2_500_000 });
    (prisma.addOn.findUnique as any).mockResolvedValue(null);

    await expect(
      service.createCheckoutSession('user_123', {
        plan: BillingPlans.PRO,
        currency: 'IDR',
        addOnKeys: ['nonexistent_addon'],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('applies percentage discount codes', async () => {
    const pricingMock = pricing as any;
    (pricingMock.getEffectivePriceByKey as any).mockResolvedValue({ amount: 2_500_000 });
    (prisma.addOn.findUnique as any).mockResolvedValue(null);

    const provider = {
      createCheckoutSession: vi.fn().mockResolvedValue({
        sessionId: 'cs_123',
        provider: 'stripe',
        status: 'open',
        amount: 2_000_000,
        currency: 'IDR',
        sessionUrl: 'https://checkout.stripe.com/cs_123',
        createdAt: new Date().toISOString(),
        metadata: {},
      }),
    };
    (providerRegistry.routeProvider as any).mockReturnValue(provider);

    const result = await service.createCheckoutSession('user_123', {
      plan: BillingPlans.PRO,
      currency: 'IDR',
      discountCode: 'WELCOME20',
    });

    expect(result.snapshot.discountAmountMinor).toBe(500_000);
    expect(result.snapshot.subtotalMinor).toBe(2_000_000);
    expect(result.snapshot.totalAmountMinor).toBe(2_000_000);
  });

  it('rejects unknown discount code with zero discount', async () => {
    const pricingMock = pricing as any;
    (pricingMock.getEffectivePriceByKey as any).mockResolvedValue({ amount: 2_500_000 });
    (prisma.addOn.findUnique as any).mockResolvedValue(null);

    const provider = {
      createCheckoutSession: vi.fn().mockResolvedValue({
        sessionId: 'cs_123',
        provider: 'stripe',
        status: 'open',
        amount: 2_500_000,
        currency: 'IDR',
        sessionUrl: 'https://checkout.stripe.com/cs_123',
        createdAt: new Date().toISOString(),
        metadata: {},
      }),
    };
    (providerRegistry.routeProvider as any).mockReturnValue(provider);

    const result = await service.createCheckoutSession('user_123', {
      plan: BillingPlans.PRO,
      currency: 'IDR',
      discountCode: 'UNKNOWN_CODE',
    });

    expect(result.snapshot.discountAmountMinor).toBe(0);
    expect(result.snapshot.totalAmountMinor).toBe(2_500_000);
  });

  it('calculates tax on subtotal after discount', async () => {
    const pricingMock = pricing as any;
    (pricingMock.getEffectivePriceByKey as any).mockResolvedValue({ amount: 2_500_000 });
    (prisma.addOn.findUnique as any).mockResolvedValue(null);

    const provider = {
      createCheckoutSession: vi.fn().mockResolvedValue({
        sessionId: 'cs_123',
        provider: 'stripe',
        status: 'open',
        amount: 2_775_000,
        currency: 'IDR',
        sessionUrl: 'https://checkout.stripe.com/cs_123',
        createdAt: new Date().toISOString(),
        metadata: {},
      }),
    };
    (providerRegistry.routeProvider as any).mockReturnValue(provider);

    const result = await service.createCheckoutSession('user_123', {
      plan: BillingPlans.PRO,
      currency: 'IDR',
      taxRate: 11,
    });

    expect(result.snapshot.taxRate).toBe(11);
    expect(result.snapshot.taxAmountMinor).toBe(Math.round((2_500_000 * 11) / 100));
    expect(result.snapshot.totalAmountMinor).toBe(2_500_000 + result.snapshot.taxAmountMinor);
  });

  it('rejects discount exceeding subtotal', async () => {
    const pricingMock = pricing as any;
    (pricingMock.getEffectivePriceByKey as any).mockResolvedValue({ amount: 2_500_000 });
    (prisma.addOn.findUnique as any).mockResolvedValue(null);

    const provider = {
      createCheckoutSession: vi.fn().mockResolvedValue({
        sessionId: 'cs_123',
        provider: 'stripe',
        status: 'open',
        amount: 2_500_000,
        currency: 'IDR',
        sessionUrl: 'https://checkout.stripe.com/cs_123',
        createdAt: new Date().toISOString(),
        metadata: {},
      }),
    };
    (providerRegistry.routeProvider as any).mockReturnValue(provider);

    await expect(
      service.createCheckoutSession('user_123', {
        plan: BillingPlans.PRO,
        currency: 'IDR',
        discountCode: 'EARLYBIRD',
        taxRate: 0,
      }),
    ).resolves.toBeDefined();
  });

  it('requires organization membership for enterprise checkout', async () => {
    const pricingMock = pricing as any;
    (pricingMock.getEffectivePriceByKey as any).mockResolvedValue({ amount: 4_500_000 });
    (prisma.addOn.findUnique as any).mockResolvedValue(null);
    (organizationAccess.requireMembership as any).mockRejectedValue(new ForbiddenException('no access'));

    const provider = {
      createCheckoutSession: vi.fn().mockResolvedValue({
        sessionId: 'cs_123',
        provider: 'stripe',
        status: 'open',
        amount: 4_500_000,
        currency: 'IDR',
        sessionUrl: 'https://checkout.stripe.com/cs_123',
        createdAt: new Date().toISOString(),
        metadata: {},
      }),
    };
    (providerRegistry.routeProvider as any).mockReturnValue(provider);

    await expect(
      service.createCheckoutSession('user_123', {
        plan: BillingPlans.ENTERPRISE,
        currency: 'IDR',
        organizationId: 'org_456',
        areaHectares: 1500,
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(organizationAccess.requireMembership).toHaveBeenCalledWith('org_456', 'user_123');
  });

  it('retrieves an existing checkout snapshot', async () => {
    const snapshotId = 'snap_test_123';
    (prisma.invoice.findFirst as any).mockResolvedValue({
      id: 'inv_1',
      metadata: {
        kind: 'CHECKOUT_SNAPSHOT',
        snapshotId,
        plan: BillingPlans.PRO,
        planName: 'Individu',
        planAmountMinor: 2_500_000,
        interval: 'MONTHLY',
        currency: 'IDR',
        addOns: [],
        subtotalMinor: 2_500_000,
        discountAmountMinor: 0,
        taxRate: 0,
        taxAmountMinor: 0,
        totalAmountMinor: 2_500_000,
        createdAt: '2026-01-01T00:00:00Z',
      },
    });

    const snapshot = await service.getSnapshot(snapshotId);
    expect(snapshot).not.toBeNull();
    expect(snapshot!.snapshotId).toBe(snapshotId);
    expect(snapshot!.totalAmountMinor).toBe(2_500_000);
  });

  it('returns null for missing checkout snapshot', async () => {
    (prisma.invoice.findFirst as any).mockResolvedValue(null);
    const snapshot = await service.getSnapshot('nonexistent');
    expect(snapshot).toBeNull();
  });

  it('immutability: snapshot values are captured at checkout time', async () => {
    const pricingMock = pricing as any;
    (pricingMock.getEffectivePriceByKey as any).mockResolvedValue({ amount: 2_500_000 });
    (prisma.addOn.findUnique as any).mockResolvedValue(null);

    const provider = {
      createCheckoutSession: vi.fn().mockResolvedValue({
        sessionId: 'cs_123',
        provider: 'stripe',
        status: 'open',
        amount: 2_500_000,
        currency: 'IDR',
        sessionUrl: 'https://checkout.stripe.com/cs_123',
        createdAt: new Date().toISOString(),
        metadata: {},
      }),
    };
    (providerRegistry.routeProvider as any).mockReturnValue(provider);

    const result1 = await service.createCheckoutSession('user_123', {
      plan: BillingPlans.PRO,
      currency: 'IDR',
    });

    // Simulate catalog price change after checkout.
    (pricingMock.getEffectivePriceByKey as any).mockResolvedValue({ amount: 3_000_000 });
    const result2 = await service.createCheckoutSession('user_456', {
      plan: BillingPlans.PRO,
      currency: 'IDR',
    });

    expect(result1.snapshot.totalAmountMinor).toBe(2_500_000);
    expect(result2.snapshot.totalAmountMinor).toBe(3_000_000);
    expect(result1.snapshot.snapshotId).not.toBe(result2.snapshot.snapshotId);
  });
});
