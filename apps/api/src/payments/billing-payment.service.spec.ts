import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import {
  BillingPaymentService,
  DUNNING_POLICY,
} from './billing-payment.service.js';

function makeMockPrisma() {
  return {
    subscription: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
    },
    payment: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    invoice: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    subscriptionPlanChange: { findUnique: vi.fn() },
    subscriptionAddOn: { findUnique: vi.fn() },
    billingAccount: { findFirst: vi.fn(), create: vi.fn() },
    membership: { findFirst: vi.fn() },
  } as any;
}

function makeMockSubscriptionService(): any {
  return { renewSubscription: vi.fn().mockResolvedValue({}) } as any;
}

function makeMockLedger(): any {
  return {
    findWebhookEvent: vi.fn().mockResolvedValue(null),
    createWebhookEvent: vi.fn().mockResolvedValue({ id: 'wh_1' }),
    markWebhookEventProcessed: vi.fn().mockResolvedValue({}),
    markWebhookEventFailed: vi.fn().mockResolvedValue({}),
  } as any;
}

function makeMockRegistry(capabilities: string[] = ['one_time_payment']): any {
  return {
    getCapabilities: vi.fn().mockReturnValue({ capabilities }),
  } as any;
}

function baseSub(overrides: Record<string, unknown> = {}) {
  return {
    id: 'sub_1',
    userId: 'user_1',
    organizationId: null,
    plan: 'PRO',
    status: 'ACTIVE',
    amount: 9_900_000,
    currency: 'IDR',
    interval: 'MONTHLY',
    failedPaymentCount: 0,
    gracePeriodEnd: null,
    suspendedAt: null,
    currentPeriodStart: new Date('2026-06-01T00:00:00Z'),
    currentPeriodEnd: new Date('2026-07-01T00:00:00Z'),
    ...overrides,
  };
}

function billingAccount() {
  return { id: 'ba_1', type: 'individual', ownerId: 'user_1', currency: 'IDR' };
}

describe('BillingPaymentService - invoices', () => {
  let prisma: any;
  let subs: any;
  let ledger: any;
  let registry: any;
  let service: BillingPaymentService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    subs = makeMockSubscriptionService();
    ledger = makeMockLedger();
    registry = makeMockRegistry();
    service = new BillingPaymentService(prisma, subs, ledger, registry);
    (prisma.billingAccount.findFirst as any).mockResolvedValue(billingAccount());
  });

  it('createPeriodInvoice: creates an OPEN invoice for the current period', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSub());
    (prisma.invoice.findFirst as any).mockResolvedValue(null);
    (prisma.invoice.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'inv_1', ...args.data }),
    );

    const invoice = await service.createPeriodInvoice('sub_1', 'user_1');

    expect(invoice.status).toBe('OPEN');
    expect(prisma.invoice.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          subscriptionId: 'sub_1',
          amount: 9_900_000,
          currency: 'IDR',
          status: 'OPEN',
        }),
      }),
    );
  });

  it('createPeriodInvoice: idempotent for an existing open period invoice', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSub());
    (prisma.invoice.findFirst as any).mockResolvedValue({
      id: 'inv_existing',
      status: 'OPEN',
      metadata: { periodStart: new Date('2026-06-01T00:00:00Z').toISOString() },
    });

    const invoice = await service.createPeriodInvoice('sub_1', 'user_1');

    expect(invoice.id).toBe('inv_existing');
    expect(prisma.invoice.create).not.toHaveBeenCalled();
  });

  it('createProrationInvoice: bills a positive proration once', async () => {
    (prisma.subscriptionPlanChange.findUnique as any).mockResolvedValue({
      id: 'pc_1',
      subscriptionId: 'sub_1',
      status: 'APPLIED',
      amountMinor: 5000,
      currency: 'IDR',
      fromPlan: 'PRO',
      toPlan: 'ENTERPRISE',
    });
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSub());
    (prisma.invoice.findFirst as any).mockResolvedValue(null);
    (prisma.invoice.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'inv_p1', ...args.data }),
    );

    const invoice = await service.createProrationInvoice('pc_1', 'user_1');

    expect(invoice.amount).toBe(5000);
    expect(prisma.invoice.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          metadata: expect.objectContaining({ kind: 'PRORATION', planChangeId: 'pc_1' }),
        }),
      }),
    );
  });

  it('createProrationInvoice: credit-only change yields no invoice', async () => {
    (prisma.subscriptionPlanChange.findUnique as any).mockResolvedValue({
      id: 'pc_2',
      subscriptionId: 'sub_1',
      status: 'APPLIED',
      amountMinor: -3000,
      currency: 'IDR',
    });
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSub());

    const result = await service.createProrationInvoice('pc_2', 'user_1');
    expect(result).toBeNull();
  });

  it('createProrationInvoice: rejects a non-applied change', async () => {
    (prisma.subscriptionPlanChange.findUnique as any).mockResolvedValue({
      id: 'pc_3',
      subscriptionId: 'sub_1',
      status: 'PENDING',
      amountMinor: 5000,
    });
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSub());

    await expect(
      service.createProrationInvoice('pc_3', 'user_1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('createAddOnInvoice: bills the add-on amount', async () => {
    (prisma.subscriptionAddOn.findUnique as any).mockResolvedValue({
      id: 'sa_1',
      subscriptionId: 'sub_1',
      addOnId: 'addon_1',
      amountMinor: 4_500_000,
      currency: 'IDR',
      quantity: 3,
    });
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSub());
    (prisma.invoice.findFirst as any).mockResolvedValue(null);
    (prisma.invoice.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'inv_a1', ...args.data }),
    );

    const invoice = await service.createAddOnInvoice('sa_1', 'user_1');

    expect(invoice.amount).toBe(4_500_000);
  });
});

describe('BillingPaymentService - payment results', () => {
  let prisma: any;
  let subs: any;
  let ledger: any;
  let registry: any;
  let service: BillingPaymentService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    subs = makeMockSubscriptionService();
    ledger = makeMockLedger();
    registry = makeMockRegistry();
    service = new BillingPaymentService(prisma, subs, ledger, registry);
    (prisma.billingAccount.findFirst as any).mockResolvedValue(billingAccount());
  });

  it('recordSuccessfulPayment: records PAID, marks invoice PAID, clears dunning', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSub());
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.payment.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'pay_1', ...args.data }),
    );
    (prisma.invoice.update as any).mockResolvedValue({});
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSub(), ...args.data }),
    );

    const result = await service.recordSuccessfulPayment({
      subscriptionId: 'sub_1',
      provider: 'stripe',
      providerPaymentId: 'pi_123',
      amountMinor: 9_900_000,
      currency: 'IDR',
      invoiceId: 'inv_1',
    });

    expect(result.duplicate).toBe(false);
    expect(prisma.invoice.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'inv_1' }, data: expect.objectContaining({ status: 'PAID' }) }),
    );
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ failedPaymentCount: 0, gracePeriodEnd: null }),
      }),
    );
  });

  it('recordSuccessfulPayment: renews the period when renewal=true', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSub());
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.payment.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'pay_2', ...args.data }),
    );
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSub(), ...args.data }),
    );

    await service.recordSuccessfulPayment({
      subscriptionId: 'sub_1',
      provider: 'stripe',
      providerPaymentId: 'pi_456',
      amountMinor: 9_900_000,
      currency: 'IDR',
      renewal: true,
    });

    expect(subs.renewSubscription).toHaveBeenCalledWith('sub_1', 'user_1');
  });

  it('recordSuccessfulPayment: idempotent by (provider, providerPaymentId)', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSub());
    (prisma.payment.findFirst as any).mockResolvedValue({
      id: 'pay_existing',
      status: 'PAID',
    });

    const result = await service.recordSuccessfulPayment({
      subscriptionId: 'sub_1',
      provider: 'stripe',
      providerPaymentId: 'pi_123',
      amountMinor: 9_900_000,
      currency: 'IDR',
    });

    expect(result.duplicate).toBe(true);
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it('recordFailedPayment: first failure -> PAST_DUE with grace period', async () => {
    let current = baseSub();
    (prisma.subscription.findUnique as any).mockImplementation(() =>
      Promise.resolve(current),
    );
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.payment.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'pay_f1', ...args.data }),
    );
    (prisma.subscription.update as any).mockImplementation((args: any) => {
      current = { ...current, ...args.data };
      return Promise.resolve(current);
    });

    const result = await service.recordFailedPayment({
      subscriptionId: 'sub_1',
      provider: 'stripe',
      providerPaymentId: 'pi_fail_1',
      amountMinor: 9_900_000,
      currency: 'IDR',
    });

    expect(result.dunning.failedPaymentCount).toBe(1);
    expect(result.dunning.status).toBe('PAST_DUE');
    expect(result.dunning.suspended).toBe(false);
  });

  it('recordFailedPayment: max retries -> SUSPENDED', async () => {
    let current = baseSub({ failedPaymentCount: DUNNING_POLICY.maxRetries - 1 });
    (prisma.subscription.findUnique as any).mockImplementation(() =>
      Promise.resolve(current),
    );
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.payment.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'pay_f2', ...args.data }),
    );
    (prisma.subscription.update as any).mockImplementation((args: any) => {
      current = { ...current, ...args.data };
      return Promise.resolve(current);
    });

    const result = await service.recordFailedPayment({
      subscriptionId: 'sub_1',
      provider: 'stripe',
      providerPaymentId: 'pi_fail_max',
      amountMinor: 9_900_000,
      currency: 'IDR',
    });

    expect(result.dunning.failedPaymentCount).toBe(DUNNING_POLICY.maxRetries);
    expect(result.dunning.status).toBe('SUSPENDED');
    expect(result.dunning.suspended).toBe(true);
  });

  it('evaluateDunning: expires a suspended subscription past its grace period', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      baseSub({
        status: 'SUSPENDED',
        gracePeriodEnd: new Date(Date.now() - 1000),
      }),
    );
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSub(), ...args.data }),
    );

    const result = await service.evaluateDunning('sub_1', 'user_1');

    expect(result.expired).toBe(true);
    expect(result.status).toBe('EXPIRED');
  });

  it('rejects a non-owner actor', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      baseSub({ userId: 'user_other' }),
    );
    await expect(
      service.createPeriodInvoice('sub_1', 'user_1'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});

describe('BillingPaymentService - webhook dispatch', () => {
  let prisma: any;
  let subs: any;
  let ledger: any;
  let registry: any;
  let service: BillingPaymentService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    subs = makeMockSubscriptionService();
    ledger = makeMockLedger();
    registry = makeMockRegistry();
    service = new BillingPaymentService(prisma, subs, ledger, registry);
    (prisma.billingAccount.findFirst as any).mockResolvedValue(billingAccount());
  });

  it('invoice.payment_failed -> recordFailedPayment + mark processed', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSub());
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.payment.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'pay_wf', ...args.data }),
    );
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSub(), ...args.data }),
    );

    const result = await service.handleBillingWebhook({
      provider: 'stripe',
      eventId: 'evt_fail_1',
      type: 'invoice.payment_failed',
      subscriptionId: 'sub_1',
      providerPaymentId: 'pi_fail_1',
      amountMinor: 9_900_000,
      currency: 'IDR',
    });

    expect(result.accepted).toBe(true);
    expect(ledger.markWebhookEventProcessed).toHaveBeenCalledWith('evt_fail_1', 'stripe');
  });

  it('invoice.paid -> recordSuccessfulPayment (renewal) + mark processed', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSub());
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.payment.create as any).mockImplementation((args: any) =>
      Promise.resolve({ id: 'pay_wp', ...args.data }),
    );
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSub(), ...args.data }),
    );

    const result = await service.handleBillingWebhook({
      provider: 'stripe',
      eventId: 'evt_paid_1',
      type: 'invoice.paid',
      subscriptionId: 'sub_1',
      providerPaymentId: 'pi_paid_1',
      amountMinor: 9_900_000,
      currency: 'IDR',
    });

    expect(result.accepted).toBe(true);
    expect(subs.renewSubscription).toHaveBeenCalled();
  });

  it('customer.subscription.deleted -> subscription CANCELLED', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(baseSub());
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ ...baseSub(), ...args.data }),
    );

    const result = await service.handleBillingWebhook({
      provider: 'stripe',
      eventId: 'evt_del_1',
      type: 'customer.subscription.deleted',
      subscriptionId: 'sub_1',
    });

    expect(result.accepted).toBe(true);
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'CANCELLED' }),
      }),
    );
  });

  it('duplicate webhook event is skipped', async () => {
    (ledger.findWebhookEvent as any).mockResolvedValue({ processed: true });

    const result = await service.handleBillingWebhook({
      provider: 'stripe',
      eventId: 'evt_dup',
      type: 'invoice.paid',
      subscriptionId: 'sub_1',
      amountMinor: 100,
      currency: 'IDR',
    });

    expect(result.duplicate).toBe(true);
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it('unsupported event type is rejected and marked failed', async () => {
    const result = await service.handleBillingWebhook({
      provider: 'stripe',
      eventId: 'evt_unknown',
      type: 'customer.created',
    });

    expect(result.accepted).toBe(false);
    expect(ledger.markWebhookEventFailed).toHaveBeenCalled();
  });
});

describe('BillingPaymentService - provider capabilities', () => {
  it('assertProviderCapability: throws when capability is not declared', () => {
    const registry = makeMockRegistry(['one_time_payment']);
    const service = new BillingPaymentService(
      makeMockPrisma(),
      makeMockSubscriptionService(),
      makeMockLedger(),
      registry,
    );

    expect(() => service.assertProviderCapability('midtrans', 'recurring_payment')).toThrow(
      BadRequestException,
    );
  });

  it('assertProviderCapability: passes when capability is declared', () => {
    const registry = makeMockRegistry(['one_time_payment', 'recurring_payment']);
    const service = new BillingPaymentService(
      makeMockPrisma(),
      makeMockSubscriptionService(),
      makeMockLedger(),
      registry,
    );

    expect(() =>
      service.assertProviderCapability('stripe', 'recurring_payment'),
    ).not.toThrow();
  });
});

describe('BillingPaymentService - dunning sweep', () => {
  let prisma: any;
  let service: BillingPaymentService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    service = new BillingPaymentService(
      prisma,
      makeMockSubscriptionService(),
      makeMockLedger(),
      makeMockRegistry(),
    );
    (prisma.subscription.update as any).mockImplementation((args: any) =>
      Promise.resolve({ id: args.where.id, ...args.data }),
    );
  });

  it('evaluateAllDunning: expires suspended subscriptions past their grace period', async () => {
    const past = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const future = new Date(Date.now() + 24 * 60 * 60 * 1000);
    (prisma.subscription.findMany as any).mockResolvedValue([
      { id: 'sub_expired', status: 'SUSPENDED', gracePeriodEnd: past },
      { id: 'sub_grace', status: 'SUSPENDED', gracePeriodEnd: future },
    ]);

    const result = await service.evaluateAllDunning();

    expect(result.evaluated).toBe(2);
    expect(result.expired).toBe(1);
    expect(result.stillInGrace).toBe(1);
    expect(result.expiredSubscriptionIds).toEqual(['sub_expired']);
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'sub_expired' },
        data: { status: 'EXPIRED' },
      }),
    );
  });

  it('evaluateAllDunning: suspends without a grace end are left untouched', async () => {
    (prisma.subscription.findMany as any).mockResolvedValue([
      { id: 'sub_no_grace', status: 'SUSPENDED', gracePeriodEnd: null },
    ]);

    const result = await service.evaluateAllDunning();

    expect(result.expired).toBe(0);
    expect(result.stillInGrace).toBe(1);
    expect(prisma.subscription.update).not.toHaveBeenCalled();
  });
});

describe('BillingPaymentService - operations overview', () => {
  let prisma: any;
  let service: BillingPaymentService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    service = new BillingPaymentService(
      prisma,
      makeMockSubscriptionService(),
      makeMockLedger(),
      makeMockRegistry(),
    );
  });

  it('getBillingOverview: aggregates subscriptions, MRR, invoices and payments', async () => {
    const now = new Date();
    (prisma.subscription.findMany as any).mockResolvedValue([
      baseSub({ id: 's1', status: 'ACTIVE', amount: 120_000, interval: 'MONTHLY' }),
      baseSub({ id: 's2', status: 'ACTIVE', amount: 1_200_000, interval: 'YEARLY' }),
      baseSub({ id: 's3', status: 'TRIAL', amount: 0, interval: 'MONTHLY' }),
      baseSub({ id: 's4', status: 'CANCELLED', amount: 500_000, interval: 'MONTHLY' }),
    ]);
    (prisma.invoice.findMany as any).mockResolvedValue([
      { id: 'i1', amount: 120_000, dueAt: null },
      { id: 'i2', amount: 240_000, dueAt: new Date(now.getTime() - 1000) },
    ]);
    (prisma.payment.findMany as any).mockResolvedValue([
      { id: 'p1', amount: 120_000 },
      { id: 'p2', amount: 80_000 },
    ]);
    (prisma.payment.count as any).mockResolvedValue(5);
    (prisma.subscription.count as any).mockResolvedValueOnce(2).mockResolvedValueOnce(3);

    const overview = await service.getBillingOverview();

    expect(overview.subscriptions.total).toBe(4);
    expect(overview.subscriptions.byStatus).toMatchObject({ ACTIVE: 2, TRIAL: 1, CANCELLED: 1 });
    // MRR = 120_000 (monthly) + 100_000 (yearly / 12) + 0 (trial)
    expect(overview.mrrMinor).toBe(220_000);
    expect(overview.outstanding.openInvoiceCount).toBe(2);
    expect(overview.outstanding.amountMinor).toBe(360_000);
    expect(overview.outstanding.overdueInvoiceCount).toBe(1);
    expect(overview.outstanding.overdueAmountMinor).toBe(240_000);
    expect(overview.payments.totalPaidRevenueMinor).toBe(200_000);
    expect(overview.payments.failedPaymentCount).toBe(5);
    expect(overview.dunning).toMatchObject({ pastDue: 2, suspended: 3, pending: 5 });
  });

  it('listInvoicesForUser: scopes to the user billing account', async () => {
    (prisma.billingAccount.findFirst as any).mockResolvedValue(billingAccount());
    (prisma.invoice.findMany as any).mockResolvedValue([{ id: 'inv_1' }, { id: 'inv_2' }]);

    const invoices = await service.listInvoicesForUser('user_1');

    expect(prisma.billingAccount.findFirst).toHaveBeenCalledWith({
      where: { ownerId: 'user_1' },
    });
    expect(prisma.invoice.findMany).toHaveBeenCalledWith({
      where: { billingAccountId: 'ba_1' },
      orderBy: { createdAt: 'desc' },
    });
    expect(invoices).toHaveLength(2);
  });

  it('listInvoicesForUser: returns empty when there is no billing account', async () => {
    (prisma.billingAccount.findFirst as any).mockResolvedValue(null);

    const invoices = await service.listInvoicesForUser('user_x');

    expect(invoices).toEqual([]);
    expect(prisma.invoice.findMany).not.toHaveBeenCalled();
  });

  it('listInvoicesForUser: prefers the organization billing account when scoped', async () => {
    (prisma.billingAccount.findFirst as any).mockResolvedValue({ id: 'ba_org' });
    (prisma.invoice.findMany as any).mockResolvedValue([]);

    await service.listInvoicesForUser('user_1', 'org_1');

    expect(prisma.billingAccount.findFirst).toHaveBeenCalledWith({
      where: { organizationId: 'org_1' },
    });
    expect(prisma.invoice.findMany).toHaveBeenCalledWith({
      where: { billingAccountId: 'ba_org' },
      orderBy: { createdAt: 'desc' },
    });
  });
});