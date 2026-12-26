import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { BillingPlans, SubscriptionStatuses } from '../billing/billing.types.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SubscriptionService } from './subscription.service.js';
import { InvoiceService } from './invoice.service.js';
import { PaymentLedgerService } from '../payments/payment-ledger.service.js';
import { SubscriptionActivationService } from './subscription-activation.service.js';
import type { PaymentVerificationStatus } from './dto/subscription-activation.dto.js';

function makeMockPrisma(): any {
  const subscriptions: any[] = [];
  const invoices: any[] = [];
  const payments: any[] = [];
  const billingAccounts: any[] = [];
  return {
    subscription: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: any }) => {
        return Promise.resolve(subscriptions.find((s) => s.id === where.id) ?? null);
      }),
      create: vi.fn().mockImplementation((args: any) => {
        const sub = { id: 'sub_' + Date.now(), ...args.data, createdAt: new Date(), updatedAt: new Date() };
        subscriptions.push(sub);
        return Promise.resolve(sub);
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: any; data: any }) => {
        const idx = subscriptions.findIndex((s) => s.id === where.id);
        if (idx !== -1) {
          subscriptions[idx] = { ...subscriptions[idx], ...data, updatedAt: new Date() };
        }
        return Promise.resolve(subscriptions[idx] ?? {});
      }),
    },
    invoice: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: any }) => {
        return Promise.resolve(invoices.find((i) => i.id === where.id) ?? null);
      }),
      create: vi.fn().mockImplementation((args: any) => {
        const inv = { id: 'inv_' + Date.now(), ...args.data, createdAt: new Date(), updatedAt: new Date() };
        invoices.push(inv);
        return Promise.resolve(inv);
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: any; data: any }) => {
        const idx = invoices.findIndex((i) => i.id === where.id);
        if (idx !== -1) {
          invoices[idx] = { ...invoices[idx], ...data, updatedAt: new Date() };
        }
        return Promise.resolve(invoices[idx] ?? {});
      }),
    },
    payment: {
      findFirst: vi.fn().mockImplementation(({ where }: { where: any }) => {
        return Promise.resolve(payments.find((p) => p.provider === where.provider && p.providerPaymentId === where.providerPaymentId) ?? null);
      }),
      findUnique: vi.fn().mockImplementation(({ where }: { where: any }) => {
        return Promise.resolve(payments.find((p) => p.id === where.id) ?? null);
      }),
      create: vi.fn().mockImplementation((args: any) => {
        const pay = { id: 'pay_' + Date.now(), ...args.data, createdAt: new Date() };
        payments.push(pay);
        return Promise.resolve(pay);
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: any; data: any }) => {
        const idx = payments.findIndex((p) => p.id === where.id);
        if (idx !== -1) {
          payments[idx] = { ...payments[idx], ...data };
        }
        return Promise.resolve(payments[idx] ?? {});
      }),
    },
    billingAccount: {
      findFirst: vi.fn().mockImplementation(({ where }: { where: any }) => {
        const found = billingAccounts.find((ba) => {
          if (where.organizationId) return ba.organizationId === where.organizationId;
          if (where.ownerId) return ba.ownerId === where.ownerId;
          return false;
        });
        return Promise.resolve(found ?? null);
      }),
      create: vi.fn().mockImplementation((args: any) => {
        const ba = { id: 'ba_' + Date.now(), ...args.data };
        billingAccounts.push(ba);
        return Promise.resolve(ba);
      }),
    },
    $transaction: vi.fn().mockImplementation(async (fn: any) => fn(this)),
  } as any;
}

describe('SubscriptionActivationService - activation lifecycle', () => {
  let prisma: any;
  let service: SubscriptionActivationService;
  let subscriptionService: any;
  let invoiceService: any;
  let ledger: any;
  let organizationAccess: any;

  const actorId = 'user_123';
  const provider = 'stripe';
  const providerPaymentId = 'pi_123';

  const activeSubscription = {
    id: 'sub_123',
    userId: 'user_123',
    organizationId: null,
    plan: BillingPlans.PRO,
    status: SubscriptionStatuses.ACTIVE,
    interval: 'MONTHLY',
    currency: 'IDR',
    amount: 2_500_000,
    billingAccountId: 'ba_1',
    autoRenew: false,
    cancelAtPeriodEnd: false,
    currentPeriodStart: new Date(),
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    metadata: {},
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    subscriptionService = new (class {})();
    invoiceService = new InvoiceService(prisma as never, organizationAccess as never);
    ledger = new PaymentLedgerService(prisma);
    organizationAccess = {
      requireMembership: vi.fn().mockResolvedValue(undefined),
    };
    service = new SubscriptionActivationService(
      prisma as never,
      subscriptionService as never,
      invoiceService as never,
      ledger as never,
      organizationAccess as never,
    );
  });

  it('activates a subscription after verified payment', async () => {
    const sub = { ...activeSubscription, status: SubscriptionStatuses.PAST_DUE };
    (prisma.subscription.findUnique as any).mockResolvedValue(sub);
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.subscription.update as any).mockResolvedValue({ ...sub, status: SubscriptionStatuses.ACTIVE });
    (prisma.invoice.update as any).mockResolvedValue({});
    (prisma.payment.create as any).mockResolvedValue({ id: 'pay_new' });
    (prisma.billingAccount.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.create as any).mockResolvedValue({ id: 'ba_new' });
    vi.spyOn(ledger, 'markWebhookEventProcessed').mockResolvedValue({});

    const result = await service.activateAfterPayment(actorId, {
      providerPaymentId,
      provider,
      verificationStatus: 'VERIFIED' as PaymentVerificationStatus,
      subscriptionId: 'sub_123',
    });

    expect(result.activated).toBe(true);
    expect(result.subscriptionId).toBe('sub_123');
    expect(result.status).toBe(SubscriptionStatuses.ACTIVE);
    expect(prisma.subscription.update).toHaveBeenCalledWith({
      where: { id: 'sub_123' },
      data: expect.objectContaining({ status: SubscriptionStatuses.ACTIVE }),
    });
  });

  it('is idempotent: already-paid payment returns ALREADY_ACTIVE', async () => {
    (prisma.payment.findFirst as any).mockResolvedValue({
      id: 'pay_existing',
      status: 'PAID',
      subscriptionId: 'sub_123',
      metadata: { invoiceId: 'inv_existing' },
    });

    const result = await service.activateAfterPayment(actorId, {
      providerPaymentId,
      provider,
      verificationStatus: 'VERIFIED' as PaymentVerificationStatus,
      subscriptionId: 'sub_123',
    });

    expect(result.activated).toBe(false);
    expect(result.status).toBe('ALREADY_ACTIVE');
    expect(result.reason).toContain('already processed');
  });

  it('rejects duplicate webhook event', async () => {
    const result = await service.activateAfterPayment(actorId, {
      providerPaymentId,
      provider,
      verificationStatus: 'DUPLICATE' as PaymentVerificationStatus,
      subscriptionId: 'sub_123',
    });

    expect(result.activated).toBe(false);
    expect(result.status).toBe('DUPLICATE');
    expect(result.reason).toContain('Duplicate');
  });

  it('marks subscription EXPIRED on failed payment', async () => {
    const sub = { ...activeSubscription };
    (prisma.subscription.findUnique as any).mockResolvedValue(sub);
    (prisma.payment.findFirst as any).mockResolvedValue(null);

    const result = await service.activateAfterPayment(actorId, {
      providerPaymentId,
      provider,
      verificationStatus: 'FAILED' as PaymentVerificationStatus,
      subscriptionId: 'sub_123',
    });

    expect(result.activated).toBe(false);
    expect(result.status).toBe('EXPIRED');
    expect(prisma.subscription.update).toHaveBeenCalledWith({
      where: { id: 'sub_123' },
      data: expect.objectContaining({ status: 'EXPIRED' }),
    });
  });

  it('marks subscription CANCELLED on refunded payment', async () => {
    const sub = { ...activeSubscription };
    (prisma.subscription.findUnique as any).mockResolvedValue(sub);
    (prisma.payment.findFirst as any).mockResolvedValue(null);

    const result = await service.activateAfterPayment(actorId, {
      providerPaymentId,
      provider,
      verificationStatus: 'REFUNDED' as PaymentVerificationStatus,
      subscriptionId: 'sub_123',
    });

    expect(result.activated).toBe(false);
    expect(result.status).toBe('CANCELLED');
  });

  it('puts subscription in PAST_DUE on pending payment', async () => {
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.subscription.create as any).mockResolvedValue({
      id: 'sub_pending',
      ...activeSubscription,
      status: SubscriptionStatuses.PAST_DUE,
    });
    (prisma.billingAccount.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.create as any).mockResolvedValue({ id: 'ba_new' });

    const result = await service.activateAfterPayment(actorId, {
      providerPaymentId,
      provider,
      verificationStatus: 'PENDING' as PaymentVerificationStatus,
    });

    expect(result.activated).toBe(false);
    expect(result.status).toBe('PAST_DUE');
    expect(result.reason).toContain('pending');
  });

  it('throws BadRequest when no subscription ID or invoice for VERIFIED', async () => {
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.subscription.findUnique as any).mockResolvedValue(null);

    await expect(
      service.activateAfterPayment(actorId, {
        providerPaymentId,
        provider,
        verificationStatus: 'VERIFIED' as PaymentVerificationStatus,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('resolves subscription ID from invoice when not provided', async () => {
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    const sub = { ...activeSubscription, status: SubscriptionStatuses.PAST_DUE };
    (prisma.invoice.findUnique as any).mockResolvedValue({ id: 'inv_1', subscriptionId: 'sub_123' });
    (prisma.subscription.findUnique as any).mockResolvedValue(sub);
    (prisma.subscription.update as any).mockResolvedValue({ ...sub, status: SubscriptionStatuses.ACTIVE });
    (prisma.invoice.update as any).mockResolvedValue({});
    (prisma.payment.create as any).mockResolvedValue({ id: 'pay_new' });
    (prisma.billingAccount.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.create as any).mockResolvedValue({ id: 'ba_new' });
    vi.spyOn(ledger, 'markWebhookEventProcessed').mockResolvedValue({});

    const result = await service.activateAfterPayment(actorId, {
      providerPaymentId,
      provider,
      verificationStatus: 'VERIFIED' as PaymentVerificationStatus,
      invoiceId: 'inv_1',
    });

    expect(result.activated).toBe(true);
    expect(result.subscriptionId).toBe('sub_123');
  });

  it('requires organization membership for org subscription activation', async () => {
    const orgSub = { ...activeSubscription, organizationId: 'org_456', userId: null };
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.subscription.findUnique as any).mockResolvedValue(orgSub);
    (organizationAccess.requireMembership as any).mockRejectedValue(new ForbiddenException('no access'));

    await expect(
      service.activateAfterPayment(actorId, {
        providerPaymentId,
        provider,
        verificationStatus: 'VERIFIED' as PaymentVerificationStatus,
        subscriptionId: 'sub_123',
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(organizationAccess.requireMembership).toHaveBeenCalledWith('org_456', 'user_123');
  });

  it('renews a subscription and creates a new invoice', async () => {
    const sub = { ...activeSubscription, currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) };
    (prisma.subscription.findUnique as any).mockResolvedValue(sub);
    (prisma.subscription.update as any).mockResolvedValue({ ...sub, status: SubscriptionStatuses.ACTIVE });
    (prisma.invoice.create as any).mockResolvedValue({ id: 'inv_renewal' });
    (prisma.payment.create as any).mockResolvedValue({ id: 'pay_renewal' });
    (prisma.billingAccount.findFirst as any).mockResolvedValue(null);
    (prisma.billingAccount.create as any).mockResolvedValue({ id: 'ba_new' });

    const result = await service.renewSubscription(
      actorId,
      'sub_123',
      'pi_renewal',
      provider,
      2_500_000,
      'IDR',
    );

    expect(result.activated).toBe(true);
    expect(result.invoiceId).toBe('inv_renewal');
    expect(result.paymentId).toBe('pi_renewal');
    expect(prisma.invoice.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'PAID' }) }),
    );
  });

  it('throws NotFoundException when renewing missing subscription', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(null);

    await expect(
      service.renewSubscription(actorId, 'sub_missing', 'pi_x', provider, 100, 'IDR'),
    ).rejects.toThrow(NotFoundException);
  });

  it('cancels a subscription immediately', async () => {
    const sub = { ...activeSubscription };
    (prisma.subscription.findUnique as any).mockResolvedValue(sub);
    (prisma.subscription.update as any).mockResolvedValue({ ...sub, status: SubscriptionStatuses.CANCELLED });

    const result = await service.cancelSubscription(actorId, 'sub_123', true);

    expect(result.activated).toBe(false);
    expect(result.status).toBe(SubscriptionStatuses.CANCELLED);
    expect(prisma.subscription.update).toHaveBeenCalledWith({
      where: { id: 'sub_123' },
      data: expect.objectContaining({ status: SubscriptionStatuses.CANCELLED, canceledAt: expect.any(Date) }),
    });
  });

  it('cancels a subscription at period end', async () => {
    const sub = { ...activeSubscription };
    (prisma.subscription.findUnique as any).mockResolvedValue(sub);
    (prisma.subscription.update as any).mockResolvedValue({ ...sub, cancelAtPeriodEnd: true });

    const result = await service.cancelSubscription(actorId, 'sub_123', false);

    expect(result.activated).toBe(false);
    expect(result.reason).toContain('period end');
  });

  it('refunds a payment and cancels subscription on full refund', async () => {
    const payment = {
      id: 'pay_1',
      subscriptionId: 'sub_123',
      amount: 2_500_000,
      status: 'PAID',
      metadata: {},
    };
    const sub = { ...activeSubscription, id: 'sub_123' };
    (prisma.payment.findUnique as any).mockResolvedValue(payment);
    (prisma.subscription.findUnique as any).mockResolvedValue(sub);
    (prisma.payment.update as any).mockResolvedValue({ ...payment, status: 'REFUNDED' });
    (prisma.subscription.update as any).mockResolvedValue({ ...sub, status: SubscriptionStatuses.CANCELLED });

    const result = await service.refundPayment(actorId, 'pay_1');

    expect(result.activated).toBe(false);
    expect(result.paymentId).toBe('pay_1');
    expect(prisma.payment.update).toHaveBeenCalledWith({
      where: { id: 'pay_1' },
      data: expect.objectContaining({ status: 'REFUNDED' }),
    });
  });

  it('refunds a payment partially without cancelling subscription', async () => {
    const payment = {
      id: 'pay_1',
      subscriptionId: 'sub_123',
      amount: 2_500_000,
      status: 'PAID',
      metadata: {},
    };
    const sub = { ...activeSubscription, id: 'sub_123' };
    (prisma.payment.findUnique as any).mockResolvedValue(payment);
    (prisma.subscription.findUnique as any).mockResolvedValue(sub);
    (prisma.payment.update as any).mockResolvedValue({ ...payment, status: 'REFUNDED', refundAmount: 500_000 });

    const result = await service.refundPayment(actorId, 'pay_1', 500_000, 'partial');

    expect(result.activated).toBe(false);
    expect(prisma.subscription.update).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when refunding missing payment', async () => {
    (prisma.payment.findUnique as any).mockResolvedValue(null);

    await expect(
      service.refundPayment(actorId, 'pay_missing'),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejects subscription activation when actor is not the owner', async () => {
    const otherSub = { ...activeSubscription, userId: 'user_other' };
    (prisma.payment.findFirst as any).mockResolvedValue(null);
    (prisma.subscription.findUnique as any).mockResolvedValue(otherSub);
    (organizationAccess.requireMembership as any).mockResolvedValue(undefined);

    await expect(
      service.activateAfterPayment(actorId, {
        providerPaymentId,
        provider,
        verificationStatus: 'VERIFIED' as PaymentVerificationStatus,
        subscriptionId: 'sub_123',
      }),
    ).rejects.toThrow(ForbiddenException);
  });
});
