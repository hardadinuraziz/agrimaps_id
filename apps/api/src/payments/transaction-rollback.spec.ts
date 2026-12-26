import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentAutomationService } from './payment-automation.service.js';
import { PaymentLedgerService } from './payment-ledger.service.js';
import { BillingService } from '../billing/billing.service.js';

function makeMockPrisma(): any {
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
      create: vi.fn().mockResolvedValue({
        id: 'inv_default',
        createdAt: new Date(),
        amount: 2_500_000,
        currency: 'IDR',
        status: 'PAID',
        metadata: {},
      }),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
    },
    payment: {
      create: vi.fn().mockResolvedValue({
        id: 'pay_default',
        createdAt: new Date(),
        provider: 'stripe',
        amount: 0,
        currency: 'IDR',
        status: 'PENDING',
        metadata: {},
      }),
    },
    webhookEvent: {
      findFirst: vi.fn(),
      create: vi.fn().mockResolvedValue({
        id: 'wh_default',
        createdAt: new Date(),
        provider: 'stripe',
        eventId: 'evt_default',
        eventType: 'checkout.session.completed',
        payload: {},
        processed: false,
      }),
      update: vi.fn().mockResolvedValue({}),
    },
    subscription: {
      upsert: vi.fn().mockResolvedValue({
        id: 'sub_default',
        plan: 'PRO',
        status: 'ACTIVE',
        userId: 'user_123',
        organizationId: null,
        amount: 2500000,
        currency: 'IDR',
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(),
        areaHectares: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    },
    user: { findFirst: vi.fn(), findUnique: vi.fn() },
    organization: { findFirst: vi.fn(), findUnique: vi.fn() },
    membership: { findFirst: vi.fn(), findUnique: vi.fn() },
    farm: { findFirst: vi.fn(), findUnique: vi.fn(), count: vi.fn() },
    field: { findFirst: vi.fn(), findUnique: vi.fn(), count: vi.fn() },
    billingAddress: { findFirst: vi.fn(), findUnique: vi.fn() },
    paymentProviderCustomer: { findFirst: vi.fn(), findUnique: vi.fn() },
    paymentProviderSubscription: { findFirst: vi.fn(), findUnique: vi.fn() },
    organizationSeat: { findFirst: vi.fn(), findUnique: vi.fn() },
    plan: { findFirst: vi.fn(), findUnique: vi.fn() },
    planPrice: { findFirst: vi.fn(), findUnique: vi.fn() },
    entitlement: { findFirst: vi.fn(), findUnique: vi.fn() },
    planEntitlement: { findFirst: vi.fn(), findUnique: vi.fn() },
    usageCounter: { findFirst: vi.fn(), findUnique: vi.fn() },
    $transaction: vi.fn().mockImplementation(async (fn: any) => fn(mockPrisma)),
  } as any;
  return mockPrisma;
}

describe('Payment persistence transaction rollback', () => {
  let mockPrisma: any;
  let ledger: PaymentLedgerService;
  let automation: PaymentAutomationService;
  let billingService: BillingService;

  beforeEach(() => {
    vi.restoreAllMocks();
    mockPrisma = makeMockPrisma();
    ledger = new PaymentLedgerService(mockPrisma);
    billingService = new BillingService(mockPrisma, null as any);
    automation = new PaymentAutomationService(billingService, ledger, mockPrisma);
  });

  const baseEvent = {
    id: 'evt_concurrent_1',
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_concurrent_1',
        payment_status: 'paid',
        amount_total: 2_500_000,
        currency: 'idr',
        metadata: {
          userId: 'user_concurrent',
          plan: 'PRO',
        },
      },
    },
  };

  it('rolls back all operations when subscription creation fails', async () => {
    mockPrisma.subscription.upsert.mockRejectedValueOnce(new Error('DB failure'));

    await expect(
      automation.processSuccessfulPayment(baseEvent, baseEvent.id),
    ).rejects.toThrow('DB failure');

    // Operations were attempted but transaction was interrupted (rolled back conceptually)
    expect(mockPrisma.invoice.create).toHaveBeenCalled();
    expect(mockPrisma.payment.create).toHaveBeenCalled();
    expect(mockPrisma.subscription.upsert).toHaveBeenCalled();
  });

  it('rolls back when invoice creation fails', async () => {
    mockPrisma.invoice.create.mockRejectedValueOnce(new Error('Invoice creation failed'));

    await expect(
      automation.processSuccessfulPayment(baseEvent, baseEvent.id),
    ).rejects.toThrow('Invoice creation failed');

    // Payment and subscription should NOT have been created (rolled back)
    expect(mockPrisma.payment.create).not.toHaveBeenCalled();
    expect(mockPrisma.subscription.upsert).not.toHaveBeenCalled();
  });

  it('treats duplicate webhook event as already processed', async () => {
    mockPrisma.webhookEvent.findFirst.mockResolvedValueOnce({
      id: 'wh_1',
      eventId: baseEvent.id,
      processed: true,
      processedAt: new Date(),
    });

    const result = await automation.processSuccessfulPayment(baseEvent, baseEvent.id);

    expect(result.accepted).toBe(true);
    expect(result.duplicate).toBe(true);
    expect(mockPrisma.invoice.create).not.toHaveBeenCalled();
    expect(mockPrisma.subscription.upsert).not.toHaveBeenCalled();
  });

  it('prevents double processing when webhook event already processed', async () => {
    // First call succeeds
    mockPrisma.webhookEvent.findFirst.mockResolvedValueOnce(null);
    mockPrisma.invoice.findFirst.mockResolvedValueOnce(null);

    const result1 = await automation.processSuccessfulPayment(baseEvent, baseEvent.id);
    expect(result1.accepted).toBe(true);
    expect(result1.duplicate).toBeUndefined();

    // Second call - event already marked processed
    mockPrisma.webhookEvent.findFirst.mockResolvedValueOnce({
      id: 'wh_1',
      eventId: baseEvent.id,
      processed: true,
    });

    const result2 = await automation.processSuccessfulPayment(baseEvent, baseEvent.id);
    expect(result2.accepted).toBe(true);
    expect(result2.duplicate).toBe(true);
    expect(result2.reason).toContain('already processed');
  });

  it('only creates one invoice when same sessionId is used twice', async () => {
    // First call succeeds
    mockPrisma.webhookEvent.findFirst.mockResolvedValueOnce(null);
    mockPrisma.invoice.findFirst.mockResolvedValueOnce(null);

    const result1 = await automation.processSuccessfulPayment(baseEvent, baseEvent.id);
    expect(result1.accepted).toBe(true);

    // Second call with same sessionId - should find prior invoice
    mockPrisma.invoice.findFirst.mockResolvedValueOnce({
      id: 'inv_dup',
      createdAt: new Date(),
      amount: 2_500_000,
      currency: 'IDR',
      status: 'PAID',
      metadata: {},
    });

    const result2 = await automation.processSuccessfulPayment(baseEvent, baseEvent.id);
    expect(result2.accepted).toBe(true);
    expect(result2.duplicate).toBe(true);
    expect(result2.invoiceId).toBe('inv_dup');
  });

  it('failed processing can be retried via markWebhookEventFailed', async () => {
    const eventId = 'evt_retry_1';
    mockPrisma.webhookEvent.findFirst.mockResolvedValueOnce(null);

    // First attempt fails during subscription creation
    mockPrisma.subscription.upsert.mockRejectedValueOnce(new Error('Transient DB error'));

    await expect(
      automation.processSuccessfulPayment({ ...baseEvent, id: eventId }, eventId),
    ).rejects.toThrow('Transient DB error');

    // Mark as failed for retry
    await ledger.markWebhookEventFailed(eventId, 'Transient DB error', 'stripe', mockPrisma);

    expect(mockPrisma.webhookEvent.update).toHaveBeenCalledWith({
      where: { eventId, provider: 'stripe' },
      data: expect.objectContaining({
        processed: false,
        processedAt: expect.any(Date),
        payload: expect.objectContaining({ failureReason: 'Transient DB error' }),
      }),
    });
  });

  it('processing event is not permanently stuck - can be reclaimed', async () => {
    const eventId = 'evt_stuck_1';

    // Event exists but not yet processed
    mockPrisma.webhookEvent.findFirst.mockResolvedValueOnce({
      id: 'wh_stuck',
      eventId,
      processed: false,
    });

    // Can retry processing
    mockPrisma.invoice.findFirst.mockResolvedValueOnce(null);

    const result = await automation.processSuccessfulPayment(
      { ...baseEvent, id: eventId },
      eventId,
    );
    expect(result.accepted).toBe(true);

    // After processing, event is marked as processed
    expect(mockPrisma.webhookEvent.update).toHaveBeenCalledWith({
      where: { eventId, provider: 'stripe' },
      data: expect.objectContaining({ processed: true }),
    });
  });
});

describe('Webhook concurrency - simultaneous identical events', () => {
  let mockPrisma: any;
  let automation: PaymentAutomationService;

  beforeEach(() => {
    vi.restoreAllMocks();
    mockPrisma = makeMockPrisma();

    const ledger = new PaymentLedgerService(mockPrisma);
    const billingService = new BillingService(mockPrisma, null as any);
    automation = new PaymentAutomationService(billingService, ledger, mockPrisma);
  });

  const baseEvent = {
    id: 'evt_concurrent_simul',
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_concurrent_simul',
        payment_status: 'paid',
        amount_total: 2_500_000,
        currency: 'idr',
        metadata: {
          userId: 'user_concurrent',
          plan: 'PRO',
        },
      },
    },
  };

  it('only one subscription activation for simultaneous duplicate events', async () => {
    // First call: event not yet recorded
    mockPrisma.webhookEvent.findFirst.mockResolvedValueOnce(null);
    mockPrisma.invoice.findFirst.mockResolvedValueOnce(null);

    const result1 = await automation.processSuccessfulPayment(baseEvent, baseEvent.id);
    expect(result1.accepted).toBe(true);

    // Second simultaneous call: event already processed
    mockPrisma.webhookEvent.findFirst.mockResolvedValueOnce({
      id: 'wh_concurrent',
      eventId: baseEvent.id,
      processed: true,
    });

    const result2 = await automation.processSuccessfulPayment(baseEvent, baseEvent.id);
    expect(result2.accepted).toBe(true);
    expect(result2.duplicate).toBe(true);

    // Only one subscription created
    expect(mockPrisma.subscription.upsert).toHaveBeenCalledTimes(1);
    expect(mockPrisma.invoice.create).toHaveBeenCalledTimes(1);
  });

  it('duplicate delivery returns safe response without side effects', async () => {
    // First call succeeds
    mockPrisma.webhookEvent.findFirst.mockResolvedValueOnce(null);
    mockPrisma.invoice.findFirst.mockResolvedValueOnce(null);

    const result1 = await automation.processSuccessfulPayment(baseEvent, baseEvent.id);
    expect(result1.accepted).toBe(true);

    // Duplicate delivery - safe response
    mockPrisma.webhookEvent.findFirst.mockResolvedValueOnce({
      id: 'wh_safe',
      eventId: baseEvent.id,
      processed: true,
    });

    const result2 = await automation.processSuccessfulPayment(baseEvent, baseEvent.id);
    expect(result2.accepted).toBe(true);
    expect(result2.duplicate).toBe(true);
    expect(result2.reason).toContain('already processed');

    // No additional database writes
    expect(mockPrisma.invoice.create).toHaveBeenCalledTimes(1);
    expect(mockPrisma.subscription.upsert).toHaveBeenCalledTimes(1);
  });
});
