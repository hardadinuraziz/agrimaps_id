import { createHmac } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BillingPlans, SubscriptionStatuses } from '../billing/billing.types.js';
import { PaymentAutomationService } from './payment-automation.service.js';
import { PaymentGatewayService } from './payment-gateway.service.js';
import { PaymentLedgerService } from './payment-ledger.service.js';

describe('PaymentGatewayService', () => {
  beforeEach(() => {
    process.env.PAYMENT_PROVIDER = 'mock';
    delete process.env.STRIPE_SECRET_KEY;
    delete process.env.STRIPE_WEBHOOK_SECRET;
  });

  it('creates a mock checkout session for an authenticated paid plan', async () => {
    const pricing = {
      getEffectivePriceByKey: vi.fn().mockResolvedValue({ amount: 2_500_000 }),
    };
    const service = new PaymentGatewayService(undefined, pricing as never);
    const session = await service.createCheckoutSession({
      userId: 'user_123',
      plan: BillingPlans.PRO,
      customerEmail: 'owner@example.com',
    });

    expect(session.provider).toBe('mock');
    expect(session.plan).toBe(BillingPlans.PRO);
    expect(session.amount).toBe(2_500_000);
    expect(session.url).toContain('demo=1');
  });

  it('creates an IDR corporate quote based on organization area in mock mode', async () => {
    const pricing = {
      getEffectivePriceByKey: vi.fn().mockResolvedValue({ amount: 4_500_000 }),
    };
    const service = new PaymentGatewayService(undefined, pricing as never);
    const session = await service.createCheckoutSession({
      userId: 'billing-admin',
      organizationId: 'org_123',
      areaHectares: 1500,
      plan: BillingPlans.ENTERPRISE,
    });

    expect(session).toMatchObject({
      plan: BillingPlans.ENTERPRISE,
      amount: 5_000_000,
      currency: 'IDR',
      metadata: {
        organizationId: 'org_123',
        areaHectares: 1500,
        billingUnit: 'per_organization',
      },
    });
  });

  it('requires an organization and area for corporate checkout', async () => {
    const service = new PaymentGatewayService();
    await expect(
      service.createCheckoutSession({
        userId: 'billing-admin',
        plan: BillingPlans.ENTERPRISE,
      }),
    ).rejects.toThrow('organizationId and areaHectares');
  });

  it('keeps live corporate checkout disabled until reconciliation is verified', async () => {
    process.env.PAYMENT_PROVIDER = 'stripe';
    process.env.STRIPE_SECRET_KEY = 'sk_test_123';
    const service = new PaymentGatewayService();

    await expect(
      service.createCheckoutSession({
        userId: 'billing-admin',
        organizationId: 'org_123',
        areaHectares: 1500,
        plan: BillingPlans.ENTERPRISE,
      }),
    ).rejects.toThrow('reconciliation are verified');
    delete process.env.STRIPE_SECRET_KEY;
  });

  it('uses the Stripe bearer token when Stripe is enabled', async () => {
    process.env.PAYMENT_PROVIDER = 'stripe';
    process.env.STRIPE_SECRET_KEY = 'sk_test_123';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'cs_test_123',
        status: 'open',
        url: 'https://checkout.stripe.com/test_session',
      }),
      text: async () => '',
    });
    vi.stubGlobal('fetch', fetchMock);

    const service = new PaymentGatewayService(
      undefined,
      { getEffectivePriceByKey: vi.fn().mockResolvedValue({ amount: 2_500_000 }) } as never,
    );
    const session = await service.createCheckoutSession({
      userId: 'user_456',
      plan: BillingPlans.PRO,
      customerEmail: 'owner@example.com',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.stripe.com/v1/checkout/sessions',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: expect.stringContaining('Bearer'),
        }),
      }),
    );
    expect(session.provider).toBe('stripe');
    vi.unstubAllGlobals();
    delete process.env.STRIPE_SECRET_KEY;
  });

  it('requires a valid, recent Stripe signature and fails closed without a secret', () => {
    const service = new PaymentGatewayService();
    expect(service.verifyWebhookSignature('{}', undefined)).toBe(false);

    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
    const signedService = new PaymentGatewayService();
    const timestamp = Math.floor(Date.now() / 1000);
    const body = '{"id":"evt_123"}';
    const signature = createHmac('sha256', 'whsec_test')
      .update(`${timestamp}.${body}`)
      .digest('hex');
    expect(
      signedService.verifyWebhookSignature(body, `t=${timestamp},v1=${signature}`),
    ).toBe(true);
    expect(
      signedService.verifyWebhookSignature(body, `t=${timestamp - 301},v1=${signature}`),
    ).toBe(false);
    delete process.env.STRIPE_WEBHOOK_SECRET;
  });

  it('uses the DB-backed price for a mock checkout session when pricing is available', async () => {
    const pricing = {
      getEffectivePriceByKey: vi.fn().mockResolvedValue({ amount: 3_200_000 }),
    };
    const service = new PaymentGatewayService(undefined, pricing as never);
    const session = await service.createCheckoutSession({
      userId: 'user_dbprice',
      plan: BillingPlans.PRO,
    });

    expect(session.amount).toBe(3_200_000);
    expect(pricing.getEffectivePriceByKey).toHaveBeenCalledWith(
      BillingPlans.PRO,
      'IDR',
      'MONTHLY',
    );
  });

  it('rejects a mock checkout session when pricing has no DB price', async () => {
    const pricing = { getEffectivePriceByKey: vi.fn().mockResolvedValue(null) };
    const service = new PaymentGatewayService(undefined, pricing as never);
    await expect(
      service.createCheckoutSession({
        userId: 'user_fallback',
        plan: BillingPlans.PRO,
      }),
    ).rejects.toThrow('No published price for plan PRO in IDR/MONTHLY.');
  });
});

describe('PaymentAutomationService', () => {
  let automation: PaymentAutomationService;
  let billingService: {
    createSubscription: ReturnType<typeof vi.fn>;
  };
  let ledgerService: PaymentLedgerService;
  let pricingMock: { getEffectivePriceByKey: ReturnType<typeof vi.fn> };

  const createdInvoices: any[] = [];
  const createdWebhookEvents: any[] = [];

  const mockPrisma = {
    billingAccount: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({
        id: 'ba_123',
        type: 'individual',
        ownerId: 'user_123',
        email: 'user_123@agrimap.ai',
        name: 'User user_123',
        currency: 'IDR',
      }),
    },
    invoice: {
      create: vi.fn().mockImplementation((args: any) => {
        const data = args.data;
        const inv = {
          id: 'inv_' + Date.now(),
          createdAt: new Date(),
          amount: data.amount,
          currency: data.currency,
          status: data.status,
          metadata: data.metadata,
        };
        createdInvoices.push(inv);
        return Promise.resolve(inv);
      }),
      findMany: vi.fn().mockResolvedValue(createdInvoices),
      findFirst: vi.fn().mockImplementation(({ where }: { where: any }) => {
        const metadata = where.metadata as any;
        if (metadata?.path?.[0] === 'sessionId') {
          const found = createdInvoices.find(
            (inv: any) => (inv.metadata as any)?.sessionId === metadata.equals,
          );
          return Promise.resolve(found ?? null);
        }
        return Promise.resolve(null);
      }),
    },
    payment: {
      create: vi.fn().mockImplementation((args: any) => {
        const data = args.data;
        return Promise.resolve({
          id: 'pay_' + Date.now(),
          createdAt: new Date(),
          provider: data.provider,
          amount: data.amount,
          currency: data.currency,
          status: data.status,
          metadata: data.metadata,
        });
      }),
      findMany: vi.fn().mockResolvedValue([]),
    },
    webhookEvent: {
      create: vi.fn().mockImplementation((args: any) => {
        const data = args.data;
        const ev = {
          id: 'wh_' + Date.now(),
          createdAt: new Date(),
          provider: data.provider,
          eventId: data.eventId,
          eventType: data.eventType,
          payload: data.payload,
          processed: false,
        };
        createdWebhookEvents.push(ev);
        return Promise.resolve(ev);
      }),
      findMany: vi.fn().mockResolvedValue(createdWebhookEvents),
      findFirst: vi.fn().mockImplementation(({ where }: { where: { eventId: string } }) => {
        const found = createdWebhookEvents.find((e: any) => e.eventId === where.eventId);
        return Promise.resolve(found ?? null);
      }),
      update: vi.fn().mockResolvedValue({}),
    },
    $transaction: vi.fn().mockImplementation(async (fn: any) => fn(mockPrisma)),
  } as any;

  beforeEach(() => {
    createdInvoices.length = 0;
    createdWebhookEvents.length = 0;
    billingService = {
      createSubscription: vi.fn().mockResolvedValue({ id: 'sub_123' }),
    };
    ledgerService = new PaymentLedgerService(mockPrisma);
    // Default: no DB price -> fall back to legacy PLAN_DEFINITIONS.
    pricingMock = { getEffectivePriceByKey: vi.fn().mockResolvedValue(null) };
    automation = new PaymentAutomationService(
      billingService as never,
      ledgerService,
      mockPrisma as never,
      pricingMock as never,
    );
  });

  function paidEvent(overrides: Record<string, unknown> = {}) {
    return {
      id: 'evt_123',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_123',
          payment_status: 'paid',
          amount_total: 2_500_000,
          currency: 'idr',
          metadata: {
            userId: 'user_123',
            plan: BillingPlans.PRO,
          },
          ...overrides,
        },
      },
    };
  }

  it('persists an individual subscription after a confirmed matching payment', async () => {
    const result = await automation.processSuccessfulPayment(paidEvent());

    expect(result.accepted).toBe(true);
    expect(billingService.createSubscription).toHaveBeenCalledWith({
      userId: 'user_123',
      plan: BillingPlans.PRO,
      status: SubscriptionStatuses.ACTIVE,
      organizationId: undefined,
      tx: expect.anything(),
    });
    const invoices = await ledgerService.listInvoices();
    expect(invoices).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          amount: 2_500_000,
          currency: 'IDR',
          sessionId: 'cs_test_123',
        }),
      ]),
    );
  });

  it('accepts a DB-priced amount that differs from the legacy plan price', async () => {
    // DB price for PRO is 3_000_000 (vs legacy 2_500_000).
    pricingMock.getEffectivePriceByKey.mockResolvedValue({ amount: 3_000_000 });
    const result = await automation.processSuccessfulPayment(
      paidEvent({ amount_total: 3_000_000 }),
    );

    expect(result.accepted).toBe(true);
    expect(pricingMock.getEffectivePriceByKey).toHaveBeenCalledWith(
      BillingPlans.PRO,
      'IDR',
      'MONTHLY',
    );
    expect(billingService.createSubscription).toHaveBeenCalledTimes(1);
  });

  it('rejects an amount that matches neither DB price nor legacy price', async () => {
    pricingMock.getEffectivePriceByKey.mockResolvedValue({ amount: 3_000_000 });
    const result = await automation.processSuccessfulPayment(
      paidEvent({ amount_total: 2_500_000 }), // legacy price, not DB price
    );
    expect(result.accepted).toBe(false);
    expect(billingService.createSubscription).not.toHaveBeenCalled();
  });

  it('rejects payloads that are missing a user identifier', async () => {
    const result = await automation.processSuccessfulPayment({
      ...paidEvent(),
      data: { object: { id: 'cs_missing_user' } },
    });
    expect(result.accepted).toBe(false);
    expect(result.reason).toContain('userId');
  });

  it('rejects events that are not a paid IDR checkout for the selected plan', async () => {
    const result = await automation.processSuccessfulPayment(
      paidEvent({ amount_total: 1, currency: 'usd' }),
    );
    expect(result.accepted).toBe(false);
    expect(result.reason).toContain('does not match');
    expect(billingService.createSubscription).not.toHaveBeenCalled();
  });

  it('does not attach a corporate subscription to an individual account', async () => {
    const result = await automation.processSuccessfulPayment(
      paidEvent({
        amount_total: 4_500_000,
        metadata: {
          userId: 'billing-admin',
          organizationId: 'org_123',
          plan: BillingPlans.ENTERPRISE,
        },
      }),
    );

    expect(result.accepted).toBe(false);
    expect(result.reason).toContain('reconciliation');
    expect(billingService.createSubscription).not.toHaveBeenCalled();
    const invoices = await ledgerService.listInvoices();
    expect(invoices).toHaveLength(0);
  });

  it('ignores a duplicate checkout session instead of duplicating its invoice', async () => {
    const event = paidEvent();
    await automation.processSuccessfulPayment(event);
    const duplicate = await automation.processSuccessfulPayment(event);

    expect(duplicate).toMatchObject({ accepted: true, duplicate: true });
    const invoices = await ledgerService.listInvoices();
    expect(invoices).toHaveLength(1);
    expect(billingService.createSubscription).toHaveBeenCalledTimes(1);
  });

  it('creates transaction tracking for webhook updates', async () => {
    const event = await ledgerService.createWebhookEvent({
      provider: 'stripe',
      eventId: 'evt_webhook_1',
      eventType: 'invoice.paid',
      payload: { userId: 'user_456', plan: BillingPlans.ENTERPRISE, status: SubscriptionStatuses.ACTIVE },
    });
    expect(event.eventType).toBe('invoice.paid');
    expect(event.processed).toBe(false);
  });
});
