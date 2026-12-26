import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BillingPlans,
  BillingFeatures,
  SubscriptionStatuses,
  calculatePlanQuote,
} from './billing.types.js';
import { BillingService } from './billing.service.js';

describe('BillingService', () => {
  let service: BillingService;
  let prisma: {
    subscription: {
      findUnique: ReturnType<typeof vi.fn>;
      upsert: ReturnType<typeof vi.fn>;
    };
  };
  let access: { requireMembership: ReturnType<typeof vi.fn> };
  let subscriptions: Map<string, Record<string, unknown>>;

  beforeEach(() => {
    subscriptions = new Map();
    prisma = {
      subscription: {
        findUnique: vi.fn(({ where }) =>
          Promise.resolve(
            subscriptions.get(where.userId ?? where.organizationId) ?? null,
          ),
        ),
        upsert: vi.fn(({ where, create, update }) => {
          const ownerId = where.userId ?? where.organizationId;
          const saved = {
            id: `subscription_${ownerId}`,
            userId: where.userId ?? null,
            organizationId: where.organizationId ?? null,
            plan: update.plan ?? create.plan,
            status: update.status ?? create.status,
            amount: update.amount ?? create.amount,
            currency: update.currency ?? create.currency,
            areaHectares: update.areaHectares ?? create.areaHectares ?? null,
            currentPeriodStart: update.currentPeriodStart ?? create.currentPeriodStart,
            currentPeriodEnd: update.currentPeriodEnd ?? create.currentPeriodEnd,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          subscriptions.set(ownerId, saved);
          return Promise.resolve(saved);
        }),
      },
    };
    access = { requireMembership: vi.fn().mockResolvedValue({ role: 'OWNER' }) };
    service = new BillingService(prisma as never, access as never);
  });

  it('returns all available paid plans', () => {
    expect(service.getPlans()).toHaveLength(3);
    expect(service.getPlans().map((plan) => plan.plan)).toEqual([
      BillingPlans.FREE,
      BillingPlans.PRO,
      BillingPlans.ENTERPRISE,
    ]);
  });

  it('quotes the individual plan in IDR per user per month', () => {
    expect(service.getQuote(BillingPlans.PRO)).toMatchObject({
      amount: 2_500_000,
      currency: 'IDR',
      billingUnit: 'per_user',
      billingCycle: 'monthly',
    });
  });

  it('prices corporate land at the base rate and each additional area step', () => {
    expect(service.getQuote(BillingPlans.ENTERPRISE, 1000)).toMatchObject({
      amount: 4_500_000,
      additionalAreaSteps: 0,
      surcharge: 0,
    });
    expect(service.getQuote(BillingPlans.ENTERPRISE, 1000.1)).toMatchObject({
      amount: 5_000_000,
      additionalAreaSteps: 1,
      surcharge: 500_000,
    });
    expect(service.getQuote(BillingPlans.ENTERPRISE, 2000)).toMatchObject({
      amount: 5_000_000,
      additionalAreaSteps: 1,
    });
    expect(service.getQuote(BillingPlans.ENTERPRISE, 2000.1)).toMatchObject({
      amount: 5_500_000,
      additionalAreaSteps: 2,
    });
  });

  it('rejects missing and invalid corporate land areas', () => {
    expect(() => service.getQuote(BillingPlans.ENTERPRISE)).toThrow(
      'positive areaHectares',
    );
    expect(() => service.getQuote(BillingPlans.ENTERPRISE, Number.NaN)).toThrow(
      'positive areaHectares',
    );
    expect(() => calculatePlanQuote(BillingPlans.ENTERPRISE, -1)).toThrow(
      'positive areaHectares',
    );
  });

  it('persists individual subscriptions and grants only active plan features', async () => {
    await service.createSubscription({
      userId: 'user-pro',
      plan: BillingPlans.PRO,
      status: SubscriptionStatuses.ACTIVE,
    });

    await expect(service.getSubscription('user-pro')).resolves.toMatchObject({
      userId: 'user-pro',
      plan: BillingPlans.PRO,
      status: SubscriptionStatuses.ACTIVE,
    });
    await expect(
      service.hasFeatureAccess('user-pro', BillingFeatures.SATELLITE_IMAGERY),
    ).resolves.toBe(true);
    await expect(
      service.hasFeatureAccess('user-pro', BillingFeatures.API_ACCESS),
    ).resolves.toBe(false);
  });

  it('returns a free default without storing an unrequested subscription', async () => {
    await expect(service.getSubscription('user-free')).resolves.toMatchObject({
      userId: 'user-free',
      plan: BillingPlans.FREE,
    });
    expect(prisma.subscription.upsert).not.toHaveBeenCalled();
  });

  it('persists corporate subscriptions only against a member organization', async () => {
    await service.createSubscription({
      organizationId: 'org-1',
      plan: BillingPlans.ENTERPRISE,
      areaHectares: 1001,
    });

    await expect(service.getSubscription('owner-1', 'org-1')).resolves.toMatchObject({
      organizationId: 'org-1',
      plan: BillingPlans.ENTERPRISE,
      areaHectares: 1001,
    });
    expect(access.requireMembership).toHaveBeenCalledWith('org-1', 'owner-1');
    expect(prisma.subscription.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ amount: 5_000_000, areaHectares: 1001 }),
      }),
    );
  });

  it('does not allow a corporate plan to be written as an individual subscription', async () => {
    await expect(
      service.createSubscription({
        userId: 'user-1',
        plan: BillingPlans.ENTERPRISE,
        areaHectares: 1000,
      }),
    ).rejects.toThrow('owner must match');
  });

  it('locks access when a subscription is cancelled', async () => {
    await service.createSubscription({
      userId: 'user-cancelled',
      plan: BillingPlans.ENTERPRISE,
    }).catch(() => undefined);
    await service.createSubscription({
      organizationId: 'org-cancelled',
      plan: BillingPlans.ENTERPRISE,
      areaHectares: 1000,
      status: SubscriptionStatuses.CANCELLED,
    });

    await expect(
      service.hasFeatureAccess(
        'owner-1',
        BillingFeatures.API_ACCESS,
        'org-cancelled',
      ),
    ).resolves.toBe(false);
  });
});
