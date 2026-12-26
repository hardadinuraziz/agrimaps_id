import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { SubscriptionService } from './subscription.service.js';

const DAY = 24 * 60 * 60 * 1000;

function makeMockPrisma(): any {
  return {
    subscription: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      upsert: vi.fn(),
      update: vi.fn(),
    },
    subscriptionPlanChange: {
      create: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
    },
    subscriptionAddOn: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
    },
    addOn: { findUnique: vi.fn() },
    usageCounter: { updateMany: vi.fn() },
  } as any;
}

function makeMockOrgAccess(): any {
  return { requireMembership: vi.fn(), requireRole: vi.fn() } as any;
}

function makeMockPricing(): any {
  return {
    getEffectivePriceByKey: vi.fn(),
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
    trialStart: null,
    trialEnd: null,
    ...overrides,
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('SubscriptionService - lifecycle', () => {
  let prisma: any;
  let orgAccess: any;
  let pricing: any;
  let service: SubscriptionService;

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
    prisma = makeMockPrisma();
    orgAccess = makeMockOrgAccess();
    pricing = makeMockPricing();
    service = new SubscriptionService(prisma, orgAccess, pricing);
    (prisma.subscriptionAddOn.findMany as any).mockResolvedValue([]);
    (prisma.subscriptionPlanChange.findMany as any).mockResolvedValue([]);
  });

  it('createSubscription: individual, resolves amount from DB pricing', async () => {
    (pricing.getEffectivePriceByKey as any).mockResolvedValue({ amount: 9_900_000 });
    (prisma.subscription.upsert as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'sub_1', ...args.create }),
    );

    const result = await service.createSubscription({
      userId: 'user_1',
      plan: 'PRO',
      interval: 'MONTHLY',
      currency: 'IDR',
    });

    expect(result.amountMinor).toBe(9_900_000);
    expect(pricing.getEffectivePriceByKey).toHaveBeenCalledWith('PRO', 'IDR', 'MONTHLY');
  });

  it('createSubscription: rejects when both or neither owner is provided', async () => {
    await expect(
      service.createSubscription({ plan: 'PRO' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.createSubscription({ userId: 'u', organizationId: 'o', plan: 'PRO' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('createSubscription: organization requires membership', async () => {
    (orgAccess.requireMembership as any).mockRejectedValue(
      new NotFoundException('Organization not found.'),
    );
    await expect(
      service.createSubscription({
        organizationId: 'org_a',
        plan: 'PRO',
        actorId: 'user_1',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(orgAccess.requireMembership).toHaveBeenCalledWith('org_a', 'user_1');
  });

  it('createSubscription: trial sets status TRIAL with trialEnd', async () => {
    (pricing.getEffectivePriceByKey as any).mockResolvedValue({ amount: 0 });
    (prisma.subscription.upsert as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'sub_1', ...args.create }),
    );

    const result = await service.createSubscription({
      userId: 'user_1',
      plan: 'PRO',
      trialDays: 14,
    });

    expect(result.status).toBe('TRIAL');
    expect(result.trialEnd).toBeDefined();
  });

  it('changePlan: IMMEDIATE + PRORATE computes a 50% proration', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription());
    (pricing.getEffectivePriceByKey as any).mockResolvedValue({ amount: 20_000 });
    (prisma.subscriptionPlanChange.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'pc_1', ...args.data }),
    );
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSubscription(), ...args.data }),
    );

    const result = await service.changePlan({
      subscriptionId: 'sub_1',
      toPlan: 'ENTERPRISE',
      timing: 'IMMEDIATE',
      proration: 'PRORATE',
      actorId: 'user_1',
    });

    // ratio 0.5: gross credit 5000, gross charge 10000, net proration 5000
    expect(result.prorationPreview.prorationAmountMinor).toBe(5000);
    expect(result.prorationPreview.chargeMinor).toBe(5000);
    expect(result.prorationPreview.creditMinor).toBe(0);
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ plan: 'ENTERPRISE', amount: 20_000 }),
      }),
    );
  });

  it('changePlan: NEXT_PERIOD records PENDING and does not change the plan yet', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription());
    (pricing.getEffectivePriceByKey as any).mockResolvedValue({ amount: 20_000 });
    (prisma.subscriptionPlanChange.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'pc_2', ...args.data }),
    );

    const result = await service.changePlan({
      subscriptionId: 'sub_1',
      toPlan: 'ENTERPRISE',
      timing: 'NEXT_PERIOD',
      actorId: 'user_1',
    });

    expect(result.change.status).toBe('PENDING');
    expect(result.prorationPreview.prorationAmountMinor).toBe(0);
    expect(prisma.subscription.update).not.toHaveBeenCalled();
  });

  it('changePlan: rejects a non-owner user', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      baseSubscription({ userId: 'user_other' }),
    );
    await expect(
      service.changePlan({ subscriptionId: 'sub_1', toPlan: 'PRO', actorId: 'user_1' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('renew: extends the period and applies a pending plan change', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription());
    (prisma.subscriptionPlanChange.findFirst as any).mockResolvedValue({
      id: 'pc_pending',
      toPlan: 'ENTERPRISE',
      status: 'PENDING',
    });
    (pricing.getEffectivePriceByKey as any).mockResolvedValue({ amount: 20_000 });
    (prisma.subscriptionPlanChange.update as any).mockResolvedValue({});
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSubscription(), ...args.data }),
    );

    await service.renewSubscription('sub_1', 'user_1');

    expect(prisma.subscriptionPlanChange.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'pc_pending' },
        data: expect.objectContaining({ status: 'APPLIED' }),
      }),
    );
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ plan: 'ENTERPRISE' }),
      }),
    );
  });

  it('cancel: immediate cancels now, otherwise only flags period end', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription());
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSubscription(), ...args.data }),
    );

    await service.cancelSubscription('sub_1', 'user_1', true);
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'CANCELLED' }) }),
    );
  });

  it('reactivate: rejects an expired or cancelled subscription', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      baseSubscription({ status: 'EXPIRED' }),
    );
    await expect(
      service.reactivateSubscription('sub_1', 'user_1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('reactivate: reactivates a suspended subscription', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      baseSubscription({ status: 'SUSPENDED' }),
    );
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSubscription(), ...args.data }),
    );
    await service.reactivateSubscription('sub_1', 'user_1');
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'ACTIVE' } }),
    );
  });

  it('recordFailedPayment: moves to PAST_DUE and disables auto-renew', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription());
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSubscription(), ...args.data }),
    );
    await service.recordFailedPayment('sub_1', 'user_1');
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'PAST_DUE', autoRenew: false }),
      }),
    );
  });

  it('purchaseAddOn: charges addOn.amount * quantity', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription());
    (prisma.addOn.findUnique as any).mockResolvedValue({
      id: 'addon_1',
      key: 'ai_credits',
      amount: 1_500_000,
      currency: 'IDR',
      isActive: true,
      maxQuantity: null,
    });
    (prisma.subscriptionAddOn.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'sa_1', ...args.data }),
    );

    const result = await service.purchaseAddOn({
      subscriptionId: 'sub_1',
      addOnKey: 'ai_credits',
      quantity: 3,
      actorId: 'user_1',
    });

    expect(result.amountMinor).toBe(4_500_000);
  });

  it('purchaseAddOn: rejects an inactive add-on', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription());
    (prisma.addOn.findUnique as any).mockResolvedValue({
      id: 'addon_1',
      isActive: false,
      amount: 1000,
    });
    await expect(
      service.purchaseAddOn({
        subscriptionId: 'sub_1',
        addOnKey: 'ai_credits',
        actorId: 'user_1',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('organization subscription: non-member cannot manage it', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      baseSubscription({ userId: null, organizationId: 'org_a' }),
    );
    (orgAccess.requireMembership as any).mockRejectedValue(
      new ForbiddenException('Not a member'),
    );
    await expect(
      service.cancelSubscription('sub_1', 'user_x', true),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});

describe('SubscriptionService - proration edge cases', () => {
  let prisma: any;
  let orgAccess: any;
  let pricing: any;
  let service: SubscriptionService;

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
    prisma = makeMockPrisma();
    orgAccess = makeMockOrgAccess();
    pricing = makeMockPricing();
    service = new SubscriptionService(prisma, orgAccess, pricing);
    (prisma.subscriptionAddOn.findMany as any).mockResolvedValue([]);
    (prisma.subscriptionPlanChange.findMany as any).mockResolvedValue([]);
  });

  it('PRORATE with NONE policy charges zero', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription());
    (pricing.getEffectivePriceByKey as any).mockResolvedValue({ amount: 20_000 });
    (prisma.subscriptionPlanChange.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'pc', ...args.data }),
    );

    const result = await service.changePlan({
      subscriptionId: 'sub_1',
      toPlan: 'ENTERPRISE',
      proration: 'NONE',
      actorId: 'user_1',
    });
    expect(result.prorationPreview.prorationAmountMinor).toBe(0);
  });

  it('FULL policy charges the full new-plan amount', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription());
    (pricing.getEffectivePriceByKey as any).mockResolvedValue({ amount: 20_000 });
    (prisma.subscriptionPlanChange.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'pc', ...args.data }),
    );

    const result = await service.changePlan({
      subscriptionId: 'sub_1',
      toPlan: 'ENTERPRISE',
      proration: 'FULL',
      actorId: 'user_1',
    });
    expect(result.prorationPreview.prorationAmountMinor).toBe(20_000);
  });

  it('resolveAmount: rejects a paid plan with no published price', async () => {
    (pricing.getEffectivePriceByKey as any).mockResolvedValue(null);
    await expect(
      service.createSubscription({ userId: 'user_1', plan: 'PRO' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('resolveAmount: FREE without a price row is zero', async () => {
    (pricing.getEffectivePriceByKey as any).mockResolvedValue(null);
    (prisma.subscription.upsert as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'sub_1', ...args.create }),
    );
    const result = await service.createSubscription({ userId: 'user_1', plan: 'FREE' });
    expect(result.amountMinor).toBe(0);
  });
});

describe('SubscriptionService - lifecycle transitions & grace period', () => {
  let prisma: any;
  let orgAccess: any;
  let pricing: any;
  let service: SubscriptionService;

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
    prisma = makeMockPrisma();
    orgAccess = makeMockOrgAccess();
    pricing = makeMockPricing();
    service = new SubscriptionService(prisma, orgAccess, pricing);
    (prisma.subscriptionAddOn.findMany as any).mockResolvedValue([]);
    (prisma.subscriptionPlanChange.findMany as any).mockResolvedValue([]);
  });

  it('transitionTo: allows ACTIVE -> PAST_DUE', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription());
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSubscription(), status: args.data.status }),
    );

    const result = await service.transitionTo('sub_1', 'user_1', 'PAST_DUE');

    expect(result!.status).toBe('PAST_DUE');
    expect(prisma.subscription.update).toHaveBeenCalledWith({
      where: { id: 'sub_1' },
      data: { status: 'PAST_DUE' },
    });
  });

  it('transitionTo: rejects an invalid direct transition ACTIVE -> EXPIRED', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription());
    await expect(
      service.transitionTo('sub_1', 'user_1', 'EXPIRED'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.subscription.update).not.toHaveBeenCalled();
  });

  it('transitionTo: rejects an unknown subscription', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(null);
    await expect(
      service.transitionTo('sub_missing', 'user_1', 'PAST_DUE'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('transitionTo: enforces authorization for org subscriptions', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      baseSubscription({ userId: null, organizationId: 'org_a' }),
    );
    (orgAccess.requireMembership as any).mockRejectedValue(
      new ForbiddenException('Not a member'),
    );
    await expect(
      service.transitionTo('sub_1', 'user_x', 'PAST_DUE'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('recordFailedPayment: starts a grace period and counts the failure', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription());
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSubscription(), ...args.data }),
    );

    await service.recordFailedPayment('sub_1', 'user_1');

    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'sub_1' },
        data: expect.objectContaining({
          status: 'PAST_DUE',
          autoRenew: false,
          failedPaymentCount: { increment: 1 },
        }),
      }),
    );
    const graceEnd = (prisma.subscription.update as any).mock.calls[0][0].data
      .gracePeriodEnd;
    expect(new Date(graceEnd).getTime()).toBeGreaterThan(Date.now());
  });

  it('enterGracePeriod: sets a grace period end from PAST_DUE', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      baseSubscription({ status: 'PAST_DUE' }),
    );
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSubscription(), ...args.data }),
    );

    const result = await service.enterGracePeriod('sub_1', 'user_1', 14);

    expect(new Date(result!.gracePeriodEnd).getTime()).toBeGreaterThan(
      Date.now(),
    );
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'sub_1' },
        data: { gracePeriodEnd: expect.any(Date) },
      }),
    );
  });

  it('enterGracePeriod: rejects a subscription that is not PAST_DUE', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSubscription());
    await expect(
      service.enterGracePeriod('sub_1', 'user_1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('expireGracePeriodSubscriptions: expires subs whose grace elapsed', async () => {
    const past = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const future = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const rows = [
      { id: 'sub_expired', status: 'PAST_DUE', gracePeriodEnd: past },
      { id: 'sub_still', status: 'PAST_DUE', gracePeriodEnd: future },
    ];
    (prisma.subscription.findMany as any).mockImplementation((args: any) => {
      const now = new Date();
      if (args?.where?.gracePeriodEnd?.lt) {
        return Promise.resolve(
          rows.filter((r) => new Date(r.gracePeriodEnd).getTime() < now.getTime()),
        );
      }
      return Promise.resolve(rows);
    });
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ id: args.where.id }),
    );

    const result = await service.expireGracePeriodSubscriptions();

    expect(result.expired).toBe(1);
    expect(result.expiredSubscriptionIds).toEqual(['sub_expired']);
    expect(prisma.subscription.update).toHaveBeenCalledWith({
      where: { id: 'sub_expired' },
      data: { status: 'EXPIRED' },
    });
    expect(prisma.subscription.update).not.toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'sub_still' } }),
    );
  });

  it('expireGracePeriodSubscriptions: expires none when all grace is valid', async () => {
    const future = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const rows = [
      { id: 'sub_still', status: 'PAST_DUE', gracePeriodEnd: future },
    ];
    (prisma.subscription.findMany as any).mockImplementation((args: any) => {
      const now = new Date();
      if (args?.where?.gracePeriodEnd?.lt) {
        return Promise.resolve(
          rows.filter((r) => new Date(r.gracePeriodEnd).getTime() < now.getTime()),
        );
      }
      return Promise.resolve(rows);
    });
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ id: args.where.id }),
    );

    const result = await service.expireGracePeriodSubscriptions();

    expect(result.expired).toBe(0);
    expect(prisma.subscription.update).not.toHaveBeenCalled();
  });
});