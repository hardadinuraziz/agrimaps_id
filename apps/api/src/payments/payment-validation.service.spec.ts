import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { PaymentProviderRegistry } from './payment-provider-registry.service.js';
import { PaymentLedgerService } from './payment-ledger.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PaymentValidationService } from './payment-validation.service.js';

function makeMockPrisma(): any {
  const webhookEvents: any[] = [];
  return {
    webhookEvent: {
      findFirst: vi.fn().mockImplementation(({ where }: { where: any }) => {
        const found = webhookEvents.find(
          (e: any) => e.provider === where.provider && e.eventId === where.eventId,
        );
        return Promise.resolve(found ?? null);
      }),
      create: vi.fn().mockImplementation((args: any) => {
        const ev = {
          id: 'wh_' + Date.now(),
          provider: args.data.provider,
          eventId: args.data.eventId,
          eventType: args.data.eventType,
          payload: args.data.payload,
          processed: false,
        };
        webhookEvents.push(ev);
        return Promise.resolve(ev);
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: any; data: any }) => {
        const idx = webhookEvents.findIndex(
          (e: any) => e.provider === where.provider && e.eventId === where.eventId,
        );
        if (idx !== -1) {
          webhookEvents[idx] = { ...webhookEvents[idx], ...data };
        }
        return Promise.resolve(webhookEvents[idx] ?? {});
      }),
    },
    billingAccount: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'ba_123' }),
    },
    $transaction: vi.fn().mockImplementation(async (fn: any) => fn(this)),
  } as any;
}

describe('PaymentValidationService - webhook signatures & validation', () => {
  let prisma: any;
  let service: PaymentValidationService;
  let providerRegistry: any;
  let ledger: any;
  let organizationAccess: any;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    providerRegistry = {
      getProvider: vi.fn(),
      verifyWebhook: vi.fn().mockResolvedValue(true),
      parseWebhookEvent: vi.fn().mockResolvedValue({
        eventId: 'evt_123',
        eventType: 'payment.paid',
        paymentId: 'pi_456',
        subscriptionId: null,
      }),
      getCapabilities: vi.fn().mockReturnValue({
        supportedCurrencies: ['IDR', 'USD'],
      }),
    };
    ledger = new PaymentLedgerService(prisma);
    organizationAccess = {
      getUserOrganization: vi.fn().mockResolvedValue(null),
      requireMembership: vi.fn().mockResolvedValue(undefined),
    };
    service = new PaymentValidationService(
      prisma as never,
      providerRegistry as never,
      ledger as never,
      organizationAccess as never,
    );
  });

  it('accepts a valid webhook event with correct signature', async () => {
    (providerRegistry.verifyWebhook as any).mockResolvedValue(true);
    (providerRegistry.parseWebhookEvent as any).mockResolvedValue({
      eventId: 'evt_new_1',
      eventType: 'payment.paid',
      paymentId: 'pi_new',
      subscriptionId: null,
    });

    const result = await service.validateWebhookEvent(
      'stripe',
      JSON.stringify({ order_id: 'ord_1', gross_amount: 2_500_000, currency: 'idr', status: 'paid' }),
      'sig_valid',
      'whsec_secret',
    );

    expect(result.valid).toBe(true);
    expect(result.payment?.amountMinor).toBe(2_500_000);
    expect(result.payment?.currency).toBe('IDR');
    expect(result.payment?.status).toBe('paid');
    expect(providerRegistry.verifyWebhook).toHaveBeenCalledWith('stripe', expect.anything(), 'sig_valid', 'whsec_secret');
  });

  it('rejects webhook with invalid signature', async () => {
    (providerRegistry.verifyWebhook as any).mockResolvedValue(false);

    const result = await service.validateWebhookEvent(
      'stripe',
      '{}',
      'bad_sig',
      'whsec_secret',
    );

    expect(result.valid).toBe(false);
    expect(result.reason).toContain('signature');
  });

  it('rejects webhook missing event ID', async () => {
    (providerRegistry.verifyWebhook as any).mockResolvedValue(true);
    (providerRegistry.parseWebhookEvent as any).mockResolvedValue({
      eventId: undefined,
      eventType: 'payment.paid',
      paymentId: null,
      subscriptionId: null,
    });

    const result = await service.validateWebhookEvent(
      'stripe',
      '{}',
      'sig',
      'secret',
    );

    expect(result.valid).toBe(false);
    expect(result.reason).toContain('event ID');
  });

  it('rejects duplicate webhook event (replay protection)', async () => {
    (providerRegistry.verifyWebhook as any).mockResolvedValue(true);
    (providerRegistry.parseWebhookEvent as any).mockResolvedValue({
      eventId: 'evt_dup',
      eventType: 'payment.paid',
      paymentId: 'pi_dup',
      subscriptionId: null,
    });

    // First call: event not yet recorded.
    const result1 = await service.validateWebhookEvent(
      'stripe',
      JSON.stringify({ order_id: 'ord_1', gross_amount: 2_500_000, currency: 'idr', status: 'paid' }),
      'sig',
      'secret',
    );
    expect(result1.valid).toBe(true);

    // Simulate event already processed: findFirst returns processed event.
    (prisma.webhookEvent.findFirst as any).mockResolvedValue({
      id: 'wh_1',
      provider: 'stripe',
      eventId: 'evt_dup',
      processed: true,
      payload: { gross_amount: 2_500_000, currency: 'idr', userId: 'user_1' },
    });

    const result2 = await service.validateWebhookEvent(
      'stripe',
      JSON.stringify({ order_id: 'ord_1', gross_amount: 2_500_000, currency: 'idr', status: 'paid' }),
      'sig',
      'secret',
    );

    expect(result2.valid).toBe(false);
    expect(result2.reason).toContain('Duplicate');
    expect(result2.payment).toBeDefined();
  });

  it('rejects negative amount in webhook', async () => {
    (providerRegistry.verifyWebhook as any).mockResolvedValue(true);
    (providerRegistry.parseWebhookEvent as any).mockResolvedValue({
      eventId: 'evt_neg',
      eventType: 'payment.paid',
      paymentId: 'pi_neg',
      subscriptionId: null,
    });

    const result = await service.validateWebhookEvent(
      'stripe',
      JSON.stringify({ order_id: 'ord_1', gross_amount: -100, currency: 'idr', status: 'paid' }),
      'sig',
      'secret',
    );

    expect(result.valid).toBe(false);
    expect(result.reason).toContain('amount');
  });

  it('rejects unsupported currency', async () => {
    (providerRegistry.verifyWebhook as any).mockResolvedValue(true);
    (providerRegistry.parseWebhookEvent as any).mockResolvedValue({
      eventId: 'evt_curr',
      eventType: 'payment.paid',
      paymentId: 'pi_curr',
      subscriptionId: null,
    });
    (providerRegistry.getCapabilities as any).mockReturnValue({
      supportedCurrencies: ['IDR'],
    });

    const result = await service.validateWebhookEvent(
      'stripe',
      JSON.stringify({ order_id: 'ord_1', gross_amount: 100, currency: 'EUR', status: 'paid' }),
      'sig',
      'secret',
    );

    expect(result.valid).toBe(false);
    expect(result.reason).toContain('Currency');
  });

  it('validates client payment: amount mismatch rejects', async () => {
    const providerInstance = {
      getPaymentStatus: vi.fn().mockResolvedValue({
        amount: 3_000_000,
        currency: 'IDR',
        status: 'paid',
        paidAt: new Date(),
      }),
    };
    (providerRegistry.getProvider as any).mockReturnValue(providerInstance);

    const result = await service.validateClientPayment(
      'stripe',
      'pi_123',
      2_500_000,
      'IDR',
    );

    expect(result.valid).toBe(false);
    expect(result.reason).toContain('Amount mismatch');
    expect(providerInstance.getPaymentStatus).toHaveBeenCalledWith('pi_123');
  });

  it('validates client payment: currency mismatch rejects', async () => {
    const providerInstance = {
      getPaymentStatus: vi.fn().mockResolvedValue({
        amount: 2_500_000,
        currency: 'USD',
        status: 'paid',
        paidAt: new Date(),
      }),
    };
    (providerRegistry.getProvider as any).mockReturnValue(providerInstance);

    const result = await service.validateClientPayment(
      'stripe',
      'pi_123',
      2_500_000,
      'IDR',
    );

    expect(result.valid).toBe(false);
    expect(result.reason).toContain('Currency mismatch');
  });

  it('validates client payment: failed payment rejects', async () => {
    const providerInstance = {
      getPaymentStatus: vi.fn().mockResolvedValue({
        amount: 2_500_000,
        currency: 'IDR',
        status: 'failed',
        paidAt: null,
      }),
    };
    (providerRegistry.getProvider as any).mockReturnValue(providerInstance);

    const result = await service.validateClientPayment(
      'stripe',
      'pi_123',
      2_500_000,
      'IDR',
    );

    expect(result.valid).toBe(false);
    expect(result.reason).toContain('failed');
  });

  it('validates client payment: pending payment accepted', async () => {
    const providerInstance = {
      getPaymentStatus: vi.fn().mockResolvedValue({
        amount: 2_500_000,
        currency: 'IDR',
        status: 'pending',
        paidAt: null,
      }),
    };
    (providerRegistry.getProvider as any).mockReturnValue(providerInstance);

    const result = await service.validateClientPayment(
      'stripe',
      'pi_123',
      2_500_000,
      'IDR',
    );

    expect(result.valid).toBe(true);
    expect(result.reason).toContain('pending');
  });

  it('validates client payment: paid payment accepted', async () => {
    const providerInstance = {
      getPaymentStatus: vi.fn().mockResolvedValue({
        amount: 2_500_000,
        currency: 'IDR',
        status: 'paid',
        paidAt: new Date(),
      }),
    };
    (providerRegistry.getProvider as any).mockReturnValue(providerInstance);

    const result = await service.validateClientPayment(
      'stripe',
      'pi_123',
      2_500_000,
      'IDR',
    );

    expect(result.valid).toBe(true);
    expect(result.payment?.amountMinor).toBe(2_500_000);
    expect(result.payment?.currency).toBe('IDR');
    expect(result.payment?.status).toBe('paid');
  });

  it('provider payment lookup failure returns invalid', async () => {
    const providerInstance = {
      getPaymentStatus: vi.fn().mockRejectedValue(new Error('network error')),
    };
    (providerRegistry.getProvider as any).mockReturnValue(providerInstance);

    const result = await service.validateClientPayment(
      'stripe',
      'pi_123',
      2_500_000,
      'IDR',
    );

    expect(result.valid).toBe(false);
    expect(result.reason).toContain('lookup failed');
  });

  it('records a webhook event for idempotency tracking', async () => {
    const result = await service.recordWebhookEvent(
      'stripe',
      'evt_record',
      'payment.paid',
      { gross_amount: 2_500_000, currency: 'idr' },
    );

    expect(result.eventId).toBe('evt_record');
    expect(prisma.webhookEvent.create).toHaveBeenCalledWith({
      data: {
        provider: 'stripe',
        eventId: 'evt_record',
        eventType: 'payment.paid',
        payload: { gross_amount: 2_500_000, currency: 'idr' },
        processed: false,
      },
    });
  });

  it('returns existing webhook event when recording duplicate', async () => {
    const existing = { id: 'wh_existing', provider: 'stripe', eventId: 'evt_dup', processed: false };
    (prisma.webhookEvent.findFirst as any).mockResolvedValue(existing);

    const result = await service.recordWebhookEvent(
      'stripe',
      'evt_dup',
      'payment.paid',
      {},
    );

    expect(result).toBe(existing);
    expect(prisma.webhookEvent.create).not.toHaveBeenCalled();
  });

  it('marks a webhook event as processed', async () => {
    await service.markWebhookProcessed('evt_1', 'stripe');
    expect(prisma.webhookEvent.update).toHaveBeenCalledWith({
      where: { provider: 'stripe', eventId: 'evt_1' },
      data: { processed: true, processedAt: expect.any(Date) },
    });
  });

  it('marks a webhook event as failed', async () => {
    await service.markWebhookFailed('evt_1', 'insufficient funds', 'stripe');
    expect(prisma.webhookEvent.update).toHaveBeenCalledWith({
      where: { provider: 'stripe', eventId: 'evt_1' },
      data: expect.objectContaining({
        processed: false,
        payload: expect.objectContaining({ failureReason: 'insufficient funds' }),
      }),
    });
  });
});
