import { Injectable } from '@nestjs/common';
import { BillingService } from '../billing/billing.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PricingService } from '../pricing/pricing.service.js';
import {
  BillingPlans,
  PLAN_DEFINITIONS,
  SubscriptionStatuses,
  type BillingPlan,
} from '../billing/billing.types.js';
import { PaymentLedgerService } from './payment-ledger.service.js';

@Injectable()
export class PaymentAutomationService {
  constructor(
    private readonly billingService: BillingService,
    private readonly paymentLedgerService: PaymentLedgerService,
    private readonly prisma: PrismaService,
    private readonly pricing?: PricingService,
  ) {}

  /**
   * Resolves the expected charge amount (minor units), preferring the DB-backed
   * pricing catalog and falling back to the legacy plan definition.
   */
  private async resolveExpectedAmountMinor(
    plan: BillingPlan,
    currency: string,
    interval: 'MONTHLY' | 'YEARLY',
  ): Promise<number> {
    if (this.pricing) {
      const effective = await this.pricing.getEffectivePriceByKey(
        plan,
        currency,
        interval,
      );
      if (effective) return Number(effective.amount);
    }
    return PLAN_DEFINITIONS[plan].price;
  }

  async processSuccessfulPayment(payload: unknown, eventId?: string) {
    if (typeof payload !== 'object' || payload === null) {
      return { accepted: false, reason: 'Invalid payment event payload.' };
    }
    const event = payload as Record<string, unknown>;
    if (event.type !== 'checkout.session.completed') {
      return { accepted: false, reason: 'Unsupported payment event type.' };
    }

    const eventBody = event.data as { object?: Record<string, unknown> } | undefined;
    const eventData = eventBody?.object ?? event;
    const metadata = (eventData.metadata as Record<string, unknown> | undefined) ?? {};
    const userId = typeof metadata.userId === 'string' ? metadata.userId : undefined;
    const rawPlan =
      typeof metadata.plan === 'string' ? metadata.plan.toUpperCase() : '';
    const plan = rawPlan as BillingPlan;

    if (!userId) {
      return {
        accepted: false,
        reason: 'userId missing from payment payload',
      };
    }

    if (!Object.hasOwn(PLAN_DEFINITIONS, rawPlan)) {
      return { accepted: false, reason: 'Unsupported plan in payment metadata.' };
    }

    if (plan === BillingPlans.ENTERPRISE) {
      return {
        accepted: false,
        reason:
          'Corporate subscription activation remains disabled until webhook and organization billing reconciliation are verified.',
      };
    }

    const sessionId = typeof eventData.id === 'string' ? eventData.id : undefined;
    const amount =
      typeof eventData.amount_total === 'number'
        ? eventData.amount_total
        : Number.NaN;
    const expectedAmount = await this.resolveExpectedAmountMinor(
      plan,
      'IDR',
      'MONTHLY',
    );
    if (
      !sessionId ||
      eventData.payment_status !== 'paid' ||
      typeof eventData.currency !== 'string' ||
      eventData.currency.toLowerCase() !== 'idr' ||
      amount !== expectedAmount
    ) {
      return {
        accepted: false,
        reason: 'Payment status, currency, or amount does not match the selected plan.',
      };
    }

    return this.prisma.$transaction(async (tx) => {
      // Idempotency: check if webhook event was already processed (atomic check-and-create)
      if (eventId) {
        const existing = await this.paymentLedgerService.findWebhookEvent('stripe', eventId, tx);
        if (existing && (existing as any).processed) {
          return {
            accepted: true,
            duplicate: true,
            reason: 'Webhook event already processed.',
          };
        }
      }

      // Duplicate invoice check
      const priorInvoice = await this.paymentLedgerService.findInvoiceBySession(sessionId, tx);
      if (priorInvoice) {
        return {
          accepted: true,
          userId,
          plan,
          invoiceId: priorInvoice.id,
          upgraded: true,
          duplicate: true,
        };
      }

      // Create invoice first (correct write order: invoice before subscription)
      const invoice = await this.paymentLedgerService.recordInvoice(
        {
          userId,
          plan,
          sessionId,
          amount,
          currency: 'IDR',
          status: 'paid',
          provider: 'stripe',
        },
        tx,
      );

      // Create subscription (idempotent upsert, same transaction)
      const subscription = await this.billingService.createSubscription({
        userId,
        organizationId: undefined,
        plan,
        status: SubscriptionStatuses.ACTIVE,
        tx: tx as { subscription: { upsert: any } },
      });

      // Record audit event
      await this.paymentLedgerService.recordAuditEvent(
        {
          provider: 'stripe',
          eventType: String(event.type),
          userId,
          status: 'paid',
          payload: {
            sessionId,
            amount_total: amount,
            currency: eventData.currency,
          },
        },
        tx,
      );

      // Mark webhook event as processed
      if (eventId) {
        await this.paymentLedgerService.markWebhookEventProcessed(eventId, 'stripe', tx);
      }

      return {
        accepted: true,
        userId,
        plan,
        invoiceId: invoice.id,
        subscriptionId: subscription.id,
        upgraded: true,
      };
    });
  }

  async processMidtransNotification(
    notification: {
      orderId: string;
      statusCode: number;
      transactionStatus: string;
      fraudStatus?: string;
      grossAmount: number;
      currency?: string;
      metadata?: Record<string, unknown>;
    },
    eventId: string,
  ) {
    if (!notification.orderId) {
      return { accepted: false, reason: 'Missing order_id.' };
    }
    if (notification.statusCode !== 200) {
      return { accepted: false, reason: `Invalid status_code: ${notification.statusCode}.` };
    }
    const eligibleStatuses = ['settlement', 'capture'];
    if (!eligibleStatuses.includes(notification.transactionStatus)) {
      return {
        accepted: false,
        reason: `Transaction status not eligible: ${notification.transactionStatus}.`,
      };
    }
    if (notification.fraudStatus !== undefined && notification.fraudStatus !== 'accept') {
      return {
        accepted: false,
        reason: `Fraud status not accepted: ${notification.fraudStatus}.`,
      };
    }
    if (!notification.grossAmount || notification.grossAmount <= 0) {
      return { accepted: false, reason: 'Invalid or missing gross_amount.' };
    }

    const metadata = notification.metadata ?? {};
    const userId = typeof metadata.userId === 'string' ? metadata.userId : undefined;
    const rawPlan =
      typeof metadata.plan === 'string' ? metadata.plan.toUpperCase() : '';
    const plan = rawPlan as BillingPlan;

    if (!userId) {
      return { accepted: false, reason: 'userId missing from Midtrans metadata.' };
    }

    if (!Object.hasOwn(PLAN_DEFINITIONS, rawPlan)) {
      return { accepted: false, reason: 'Unsupported plan in Midtrans metadata.' };
    }

    if (plan === BillingPlans.ENTERPRISE) {
      return {
        accepted: false,
        reason:
          'Corporate subscription activation remains disabled until webhook and organization billing reconciliation are verified.',
      };
    }

    const expectedAmount = await this.resolveExpectedAmountMinor(
      plan,
      'IDR',
      'MONTHLY',
    );
    if (notification.grossAmount !== expectedAmount) {
      return {
        accepted: false,
        reason: `Amount mismatch: expected ${expectedAmount}, got ${notification.grossAmount}.`,
      };
    }

    if (
      notification.currency !== undefined &&
      notification.currency !== 'IDR'
    ) {
      return {
        accepted: false,
        reason: `Currency mismatch: expected IDR, got ${notification.currency}.`,
      };
    }

    return this.prisma.$transaction(async (tx) => {
      // Idempotency: check if webhook event was already processed
      const existing = await this.paymentLedgerService.findWebhookEvent('midtrans', eventId, tx);
      if (existing && (existing as any).processed) {
        return {
          accepted: true,
          duplicate: true,
          reason: 'Midtrans notification already processed.',
        };
      }

      // Check for existing payment by order_id (providerPaymentId)
      const existingPayment = await tx.payment.findFirst({
        where: {
          provider: 'midtrans' as any,
          providerPaymentId: notification.orderId,
        },
      });
      if (existingPayment && existingPayment.status === 'PAID') {
        return {
          accepted: true,
          duplicate: true,
          reason: 'Midtrans payment already recorded.',
        };
      }

      // Create invoice (correct write order: invoice before subscription).
      // recordInvoice atomically creates BillingAccount + Invoice + Payment.
      const invoice = await this.paymentLedgerService.recordInvoice(
        {
          userId,
          plan,
          sessionId: notification.orderId,
          amount: notification.grossAmount,
          currency: notification.currency ?? 'IDR',
          status: 'paid',
          provider: 'midtrans',
        },
        tx,
      );

      // Create subscription (idempotent upsert, same transaction)
      const subscription = await this.billingService.createSubscription({
        userId,
        organizationId: undefined,
        plan,
        status: SubscriptionStatuses.ACTIVE,
        tx: tx as { subscription: { upsert: any } },
      });

      // Record audit event
      await this.paymentLedgerService.recordAuditEvent(
        {
          provider: 'midtrans',
          eventType: notification.transactionStatus,
          userId,
          status: 'paid',
          payload: {
            orderId: notification.orderId,
            gross_amount: notification.grossAmount,
            currency: notification.currency,
            transaction_status: notification.transactionStatus,
            fraud_status: notification.fraudStatus,
          },
        },
        tx,
      );

      // Mark webhook event as processed
      await this.paymentLedgerService.markWebhookEventProcessed(eventId, 'midtrans', tx);

      return {
        accepted: true,
        userId,
        plan,
        invoiceId: invoice.id,
        subscriptionId: subscription.id,
        upgraded: true,
      };
    });
  }
}
