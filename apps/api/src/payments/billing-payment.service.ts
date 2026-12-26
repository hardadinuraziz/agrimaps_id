import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SubscriptionService } from '../billing/subscription.service.js';
import { PaymentLedgerService } from './payment-ledger.service.js';
import { PaymentProviderRegistry } from './payment-provider-registry.service.js';
import type { PaymentProvider } from './payment.types.js';

/**
 * Dunning policy: a failed payment moves the subscription to PAST_DUE with a
 * grace period, retried a bounded number of times; after the max retries the
 * subscription is SUSPENDED, and once the grace period also elapses it is
 * EXPIRED. Data is never deleted — access becomes read-only.
 */
export const DUNNING_POLICY = {
  maxRetries: 3,
  gracePeriodDays: 7,
  retryIntervalDays: [1, 3, 5],
} as const;

export type RecordPaymentInput = {
  subscriptionId: string;
  provider: PaymentProvider;
  providerPaymentId: string;
  amountMinor: number;
  currency: string;
  invoiceId?: string;
  paidAt?: Date;
  renewal?: boolean;
  metadata?: Record<string, unknown>;
  reason?: string;
  /** Acting user for authorization; omit for system/webhook-driven calls. */
  actorId?: string;
};

export type BillingWebhookEvent = {
  provider: PaymentProvider;
  eventId: string;
  type: string;
  subscriptionId?: string;
  providerPaymentId?: string;
  amountMinor?: number;
  currency?: string;
  invoiceId?: string;
  metadata?: Record<string, unknown>;
  reason?: string;
};

const LIFECYCLE_FAILED = new Set([
  'invoice.payment_failed',
  'invoice.payment_action_required',
]);
const LIFECYCLE_SUCCEEDED = new Set([
  'invoice.paid',
  'invoice.payment_succeeded',
]);
const LIFECYCLE_CANCELLED = new Set([
  'customer.subscription.deleted',
  'customer.subscription.canceled',
  'customer.subscription.cancelled',
]);

export const BILLING_LIFECYCLE_EVENT_TYPES = new Set<string>([
  ...LIFECYCLE_FAILED,
  ...LIFECYCLE_SUCCEEDED,
  ...LIFECYCLE_CANCELLED,
]);

/**
 * BillingPaymentService is the provider-agnostic billing engine (Phase 4). It
 * turns subscription state into invoices, records provider payment results
 * idempotently, drives dunning on failure, and applies provider lifecycle
 * webhooks. It complements (does not replace) the checkout flow in
 * PaymentAutomationService.
 */
@Injectable()
export class BillingPaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptionService: SubscriptionService,
    private readonly ledger: PaymentLedgerService,
    private readonly providerRegistry: PaymentProviderRegistry,
  ) {}

  // ---- Invoices ------------------------------------------------------------

  /** Creates (idempotently) an OPEN invoice for the subscription's current period. */
  async createPeriodInvoice(subscriptionId: string, actorId?: string) {
    const subscription = await this.loadAuthorizedSubscription(subscriptionId, actorId);
    const periodStart = new Date(subscription.currentPeriodStart);
    const periodEnd = new Date(subscription.currentPeriodEnd);

    const existing = await this.prisma.invoice.findFirst({
      where: {
        subscriptionId,
        metadata: {
          path: ['kind'],
          equals: 'PERIOD',
        },
      },
    });
    if (existing && this.isOpenForPeriod(existing, periodStart)) {
      return existing;
    }

    return this.createInvoice({
      subscriptionId,
      amountMinor: Number(subscription.amount),
      currency: subscription.currency,
      status: 'OPEN',
      dueAt: periodEnd,
      metadata: {
        subscriptionId,
        kind: 'PERIOD',
        plan: subscription.plan,
        interval: subscription.interval,
        periodStart: periodStart.toISOString(),
        periodEnd: periodEnd.toISOString(),
        userId: subscription.userId,
        organizationId: subscription.organizationId,
      },
    });
  }

  /** Creates (idempotently) an OPEN invoice for a POSITIVE-proration plan change. */
  async createProrationInvoice(planChangeId: string, actorId?: string) {
    const change = (await this.prisma.subscriptionPlanChange.findUnique({
      where: { id: planChangeId },
    })) as Record<string, any> | null;
    if (!change) throw new NotFoundException('Plan change not found.');

    const subscription = await this.loadAuthorizedSubscription(
      change.subscriptionId,
      actorId,
    );
    if (change.status !== 'APPLIED') {
      throw new BadRequestException(
        'Only applied plan changes can be invoiced for proration.',
      );
    }
    if (Number(change.amountMinor) <= 0) {
      return null; // credit-only change, nothing to charge
    }

    const existing = await this.prisma.invoice.findFirst({
      where: { metadata: { path: ['planChangeId'], equals: planChangeId } },
    });
    if (existing) return existing;

    return this.createInvoice({
      subscriptionId: subscription.id,
      amountMinor: Number(change.amountMinor),
      currency: change.currency,
      status: 'OPEN',
      metadata: {
        subscriptionId: subscription.id,
        planChangeId,
        kind: 'PRORATION',
        fromPlan: change.fromPlan,
        toPlan: change.toPlan,
      },
    });
  }

  /** Creates (idempotently) an OPEN invoice for a purchased add-on. */
  async createAddOnInvoice(subscriptionAddOnId: string, actorId?: string) {
    const addOn = (await this.prisma.subscriptionAddOn.findUnique({
      where: { id: subscriptionAddOnId },
    })) as Record<string, any> | null;
    if (!addOn) throw new NotFoundException('Subscription add-on not found.');

    const subscription = await this.loadAuthorizedSubscription(
      addOn.subscriptionId,
      actorId,
    );

    const existing = await this.prisma.invoice.findFirst({
      where: {
        metadata: { path: ['subscriptionAddOnId'], equals: subscriptionAddOnId },
      },
    });
    if (existing) return existing;

    return this.createInvoice({
      subscriptionId: subscription.id,
      amountMinor: Number(addOn.amountMinor),
      currency: addOn.currency,
      status: 'OPEN',
      metadata: {
        subscriptionId: subscription.id,
        subscriptionAddOnId,
        kind: 'ADDON',
        addOnId: addOn.addOnId,
        quantity: addOn.quantity,
      },
    });
  }

  // ---- Payment results -----------------------------------------------------

  /**
   * Records a successful (captured) payment. Idempotent by (provider,
   * providerPaymentId). Marks the invoice PAID, upserts the Payment, clears
   * dunning, and renews the period when `renewal` is set.
   */
  async recordSuccessfulPayment(input: RecordPaymentInput) {
    this.validateAmount(input.amountMinor);
    const subscription = await this.loadAuthorizedSubscription(
      input.subscriptionId,
      input.actorId,
    );

    const existing = (await this.prisma.payment.findFirst({
      where: { provider: input.provider, providerPaymentId: input.providerPaymentId },
    })) as Record<string, any> | null;
    if (existing && existing.status === 'PAID') {
      return { duplicate: true, payment: existing, subscription };
    }

    const billingAccount = await this.ensureBillingAccount(
      subscription.userId,
      subscription.organizationId,
    );

    const paidAt = input.paidAt ?? new Date();
    const payment = existing
      ? await this.prisma.payment.update({
          where: { id: existing.id },
          data: {
            status: 'PAID',
            paidAt,
            amount: input.amountMinor,
            currency: input.currency,
            subscriptionId: subscription.id,
          },
        })
      : await this.prisma.payment.create({
          data: {
            billingAccountId: billingAccount.id,
            subscriptionId: subscription.id,
            provider: input.provider,
            providerPaymentId: input.providerPaymentId,
            amount: input.amountMinor,
            currency: input.currency,
            status: 'PAID',
            paidAt,
            metadata: (input.metadata ?? {}) as any,
          },
        });

    if (input.invoiceId) {
      await this.prisma.invoice.update({
        where: { id: input.invoiceId },
        data: { status: 'PAID', paidAt },
      });
    }

    await this.clearDunning(subscription.id);

    if (input.renewal) {
      await this.subscriptionService.renewSubscription(
        subscription.id,
        subscription.userId ?? '',
      );
    }

    return { duplicate: false, payment, subscription };
  }

  /**
   * Records a failed payment. Idempotent by (provider, providerPaymentId).
   * Moves the subscription to PAST_DUE, increments the dunning counter, sets a
   * grace period, and SUSPENDS once the max retries are exhausted.
   */
  async recordFailedPayment(input: RecordPaymentInput) {
    this.validateAmount(input.amountMinor);
    const subscription = await this.loadAuthorizedSubscription(
      input.subscriptionId,
      input.actorId,
    );

    const existing = (await this.prisma.payment.findFirst({
      where: { provider: input.provider, providerPaymentId: input.providerPaymentId },
    })) as Record<string, any> | null;
    if (existing && existing.status === 'FAILED') {
      return { duplicate: true, payment: existing, dunning: await this.getDunningStatus(subscription.id, input.actorId) };
    }

    const billingAccount = await this.ensureBillingAccount(
      subscription.userId,
      subscription.organizationId,
    );

    const payment = existing
      ? await this.prisma.payment.update({
          where: { id: existing.id },
          data: {
            status: 'FAILED',
            amount: input.amountMinor,
            currency: input.currency,
            subscriptionId: subscription.id,
            metadata: { ...(input.metadata ?? {}), reason: input.reason ?? 'payment_failed' } as any,
          },
        })
      : await this.prisma.payment.create({
          data: {
            billingAccountId: billingAccount.id,
            subscriptionId: subscription.id,
            provider: input.provider,
            providerPaymentId: input.providerPaymentId,
            amount: input.amountMinor,
            currency: input.currency,
            status: 'FAILED',
            metadata: { ...(input.metadata ?? {}), reason: input.reason ?? 'payment_failed' } as any,
          },
        });

    const now = new Date();
    const failedPaymentCount = Number(subscription.failedPaymentCount ?? 0) + 1;
    const shouldSuspend = failedPaymentCount >= DUNNING_POLICY.maxRetries;
    const gracePeriodEnd = new Date(
      now.getTime() + DUNNING_POLICY.gracePeriodDays * 24 * 60 * 60 * 1000,
    );

    const updated = await this.prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        failedPaymentCount,
        gracePeriodEnd,
        status: shouldSuspend ? 'SUSPENDED' : 'PAST_DUE',
        suspendedAt: shouldSuspend ? now : subscription.suspendedAt,
        autoRenew: false,
      },
    });

    return {
      duplicate: false,
      payment,
      dunning: {
        status: updated.status,
        failedPaymentCount,
        gracePeriodEnd: gracePeriodEnd.toISOString(),
        suspended: shouldSuspend,
      },
    };
  }

  // ---- Dunning -------------------------------------------------------------

  /** Expires a SUSPENDED subscription whose grace period has elapsed. */
  async evaluateDunning(subscriptionId: string, actorId?: string) {
    const subscription = await this.loadAuthorizedSubscription(subscriptionId, actorId);
    if (
      subscription.status === 'SUSPENDED' &&
      subscription.gracePeriodEnd &&
      new Date(subscription.gracePeriodEnd).getTime() < Date.now()
    ) {
      const updated = await this.prisma.subscription.update({
        where: { id: subscription.id },
        data: { status: 'EXPIRED' },
      });
      return { expired: true, status: updated.status };
    }
    return { expired: false, status: subscription.status };
  }

  /**
   * Batch dunning sweep: expires every SUSPENDED subscription whose grace
   * period has elapsed. Intended for scheduled jobs and admin triggers; data is
   * never deleted (status flips to EXPIRED, access becomes read-only).
   */
  async evaluateAllDunning() {
    const now = new Date();
    const suspended = (await this.prisma.subscription.findMany({
      where: { status: 'SUSPENDED' },
    })) as Record<string, any>[];

    const expiredSubscriptionIds: string[] = [];
    let stillInGrace = 0;
    for (const subscription of suspended) {
      const graceEnd = subscription.gracePeriodEnd
        ? new Date(subscription.gracePeriodEnd)
        : null;
      if (graceEnd && graceEnd.getTime() < now.getTime()) {
        await this.prisma.subscription.update({
          where: { id: subscription.id },
          data: { status: 'EXPIRED' },
        });
        expiredSubscriptionIds.push(subscription.id);
      } else {
        stillInGrace += 1;
      }
    }

    return {
      evaluated: suspended.length,
      expired: expiredSubscriptionIds.length,
      stillInGrace,
      expiredSubscriptionIds,
    };
  }

  async getDunningStatus(subscriptionId: string, actorId?: string) {
    const subscription = await this.loadAuthorizedSubscription(subscriptionId, actorId);
    return {
      status: subscription.status,
      failedPaymentCount: Number(subscription.failedPaymentCount ?? 0),
      gracePeriodEnd: subscription.gracePeriodEnd
        ? new Date(subscription.gracePeriodEnd).toISOString()
        : null,
      suspendedAt: subscription.suspendedAt
        ? new Date(subscription.suspendedAt).toISOString()
        : null,
      maxRetries: DUNNING_POLICY.maxRetries,
      gracePeriodDays: DUNNING_POLICY.gracePeriodDays,
    };
  }

  // ---- Webhook dispatch ----------------------------------------------------

  /**
   * Applies a normalized provider lifecycle webhook. Idempotent by
   * (provider, eventId) via the WebhookEvent table.
   */
  async handleBillingWebhook(event: BillingWebhookEvent) {
    const existing = await this.ledger.findWebhookEvent(event.provider, event.eventId);
    if (existing && (existing as any).processed) {
      return { accepted: true, duplicate: true, reason: 'Event already processed.' };
    }
    if (!existing) {
      await this.ledger.createWebhookEvent({
        provider: event.provider,
        eventId: event.eventId,
        eventType: event.type,
        payload: { ...event } as Record<string, unknown>,
      });
    }

    try {
      let result: Record<string, unknown>;

      if (LIFECYCLE_FAILED.has(event.type)) {
        result = await this.recordFailedPayment(this.fromWebhook(event, false));
      } else if (LIFECYCLE_SUCCEEDED.has(event.type)) {
        result = await this.recordSuccessfulPayment(this.fromWebhook(event, true));
      } else if (LIFECYCLE_CANCELLED.has(event.type)) {
        result = await this.cancelFromWebhook(event);
      } else {
        await this.ledger.markWebhookEventFailed(event.eventId, `Unsupported event type: ${event.type}`, event.provider);
        return { accepted: false, reason: 'Unsupported billing webhook type.' };
      }

      await this.ledger.markWebhookEventProcessed(event.eventId, event.provider);
      return { accepted: true, ...result };
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Billing webhook failed.';
      await this.ledger.markWebhookEventFailed(event.eventId, reason, event.provider);
      return { accepted: false, reason };
    }
  }

  // ---- Operations overview -------------------------------------------------

  /**
   * Aggregated billing health for admin dashboards. Monetary totals are
   * expressed in minor units of the platform base currency (IDR); subscriptions
   * are normalized to a monthly amount (YEARLY amounts divided by 12) for MRR.
   */
  async getBillingOverview() {
    const now = new Date();
    const [subscriptions, openInvoices, paidPayments, failedPaymentCount, pastDueCount, suspendedCount] =
      await Promise.all([
        this.prisma.subscription.findMany(),
        this.prisma.invoice.findMany({ where: { status: 'OPEN' } }),
        this.prisma.payment.findMany({ where: { status: 'PAID' } }),
        this.prisma.payment.count({ where: { status: 'FAILED' } }),
        this.prisma.subscription.count({ where: { status: 'PAST_DUE' } }),
        this.prisma.subscription.count({ where: { status: 'SUSPENDED' } }),
      ]);

    const subscriptionsByStatus: Record<string, number> = {};
    let mrrMinor = 0;
    for (const subscription of subscriptions) {
      const status = String(subscription.status);
      subscriptionsByStatus[status] = (subscriptionsByStatus[status] ?? 0) + 1;
      if (status === 'ACTIVE' || status === 'TRIAL') {
        const amount = Number(subscription.amount ?? 0);
        mrrMinor +=
          subscription.interval === 'YEARLY' ? Math.round(amount / 12) : amount;
      }
    }

    let outstandingAmountMinor = 0;
    let overdueInvoiceCount = 0;
    let overdueAmountMinor = 0;
    for (const invoice of openInvoices) {
      const amount = Number(invoice.amount ?? 0);
      outstandingAmountMinor += amount;
      if (invoice.dueAt && new Date(invoice.dueAt).getTime() < now.getTime()) {
        overdueInvoiceCount += 1;
        overdueAmountMinor += amount;
      }
    }

    let totalPaidRevenueMinor = 0;
    for (const payment of paidPayments) {
      totalPaidRevenueMinor += Number(payment.amount ?? 0);
    }

    return {
      currency: 'IDR',
      generatedAt: now.toISOString(),
      subscriptions: {
        total: subscriptions.length,
        byStatus: subscriptionsByStatus,
      },
      mrrMinor,
      outstanding: {
        openInvoiceCount: openInvoices.length,
        amountMinor: outstandingAmountMinor,
        overdueInvoiceCount,
        overdueAmountMinor,
      },
      payments: {
        totalPaidRevenueMinor,
        failedPaymentCount,
      },
      dunning: {
        pastDue: pastDueCount,
        suspended: suspendedCount,
        pending: pastDueCount + suspendedCount,
      },
    };
  }

  /**
   * Lists invoices for a user's (or organization's) billing account. Scope is
   * resolved from the owning billing account; authorization is enforced by the
   * caller.
   */
  async listInvoicesForUser(userId: string, organizationId?: string) {
    const billingAccount = await this.prisma.billingAccount.findFirst(
      organizationId ? { where: { organizationId } } : { where: { ownerId: userId } },
    );
    if (!billingAccount) return [];

    return this.prisma.invoice.findMany({
      where: { billingAccountId: billingAccount.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ---- Provider capabilities ----------------------------------------------

  /** Throws when a provider does not declare a required capability. */
  assertProviderCapability(provider: PaymentProvider, capability: string) {
    const declaration = this.providerRegistry.getCapabilities(provider);
    if (!declaration.capabilities.includes(capability as any)) {
      throw new BadRequestException(
        `Provider "${provider}" does not support capability "${capability}".`,
      );
    }
    return declaration;
  }

  // ---- Helpers -------------------------------------------------------------

  private fromWebhook(event: BillingWebhookEvent, renewal: boolean): RecordPaymentInput {
    return {
      subscriptionId: event.subscriptionId ?? '',
      provider: event.provider,
      providerPaymentId: event.providerPaymentId ?? event.eventId,
      amountMinor: event.amountMinor ?? 0,
      currency: event.currency ?? 'IDR',
      invoiceId: event.invoiceId,
      renewal,
      metadata: event.metadata,
    };
  }

  private async cancelFromWebhook(event: BillingWebhookEvent) {
    if (!event.subscriptionId) {
      return { accepted: false, reason: 'subscriptionId missing from cancellation event.' };
    }
    const subscription = await this.loadAuthorizedSubscription(event.subscriptionId);
    await this.prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: 'CANCELLED', canceledAt: new Date(), cancelAtPeriodEnd: true },
    });
    return { accepted: true, subscriptionId: subscription.id, status: 'CANCELLED' };
  }

  private async createInvoice(input: {
    subscriptionId: string;
    amountMinor: number;
    currency: string;
    status: 'OPEN' | 'PAID';
    metadata: Record<string, unknown>;
    dueAt?: Date;
  }) {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: input.subscriptionId },
    })) as Record<string, any> | null;
    const billingAccount = await this.ensureBillingAccount(
      subscription?.userId,
      subscription?.organizationId,
    );

    return this.prisma.invoice.create({
      data: {
        billingAccountId: billingAccount.id,
        subscriptionId: input.subscriptionId,
        number: this.invoiceNumber(),
        status: input.status,
        amount: input.amountMinor,
        currency: input.currency,
        totalAmount: input.amountMinor,
        ...(input.dueAt ? { dueAt: input.dueAt } : {}),
        metadata: input.metadata as any,
      },
    });
  }

  private async clearDunning(subscriptionId: string) {
    await this.prisma.subscription.update({
      where: { id: subscriptionId },
      data: { failedPaymentCount: 0, gracePeriodEnd: null, suspendedAt: null },
    });
  }

  private async loadAuthorizedSubscription(subscriptionId: string, actorId?: string) {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    if (!actorId) return subscription; // system/webhook call

    if (subscription.organizationId) {
      const membership = await this.prisma.membership.findFirst({
        where: { organizationId: subscription.organizationId, userId: actorId },
      });
      if (!membership) {
        throw new ForbiddenException(
          'You do not have permission to manage this subscription.',
        );
      }
      return subscription;
    }
    if (subscription.userId && subscription.userId !== actorId) {
      throw new ForbiddenException(
        'You do not have permission to manage this subscription.',
      );
    }
    return subscription;
  }

  private async ensureBillingAccount(userId?: string, organizationId?: string) {
    const where = organizationId ? { organizationId } : { ownerId: userId };
    const existing = await this.prisma.billingAccount.findFirst({ where });
    if (existing) return existing;

    return this.prisma.billingAccount.create({
      data: organizationId
        ? {
            type: 'organization',
            organizationId,
            email: `${userId ?? 'org'}@agrimap.ai`,
            name: `Organization ${organizationId}`,
            currency: 'IDR',
          }
        : {
            type: 'individual',
            ownerId: userId,
            email: `${userId ?? 'user'}@agrimap.ai`,
            name: `User ${userId ?? 'unknown'}`,
            currency: 'IDR',
          },
    });
  }

  private isOpenForPeriod(invoice: Record<string, any>, periodStart: Date): boolean {
    if (invoice.status !== 'OPEN' && invoice.status !== 'PAID') return false;
    const meta = (invoice.metadata ?? {}) as Record<string, unknown>;
    return meta.periodStart === periodStart.toISOString();
  }

  private invoiceNumber(): string {
    return `inv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  private validateAmount(amountMinor: number) {
    if (!Number.isInteger(amountMinor) || amountMinor < 0) {
      throw new BadRequestException(
        'amountMinor must be a non-negative integer (minor currency units).',
      );
    }
  }
}