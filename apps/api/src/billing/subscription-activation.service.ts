import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SubscriptionService } from './subscription.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { BillingPlans, SubscriptionStatuses } from './billing.types.js';
import type { PaymentVerificationStatus } from './dto/subscription-activation.dto.js';
import { InvoiceService } from './invoice.service.js';
import { PaymentLedgerService } from '../payments/payment-ledger.service.js';

export type ActivationResult = {
  subscriptionId: string;
  status: string;
  activated: boolean;
  invoiceId: string | null;
  paymentId: string | null;
  reason: string | null;
};

/**
 * SubscriptionActivationService activates subscriptions only after payment
 * has been verified or an authorized trial/contract activation rule applies.
 * It handles:
 * - Successful payment -> ACTIVE subscription
 * - Pending payment -> PAST_DUE with grace period
 * - Failed payment -> FAILED, no activation
 * - Duplicate webhook -> idempotent, no double activation
 * - Refund -> revert to CANCELLED/EXPIRED
 * - Renewal -> extend period
 * - Cancellation -> CANCELLED
 */
@Injectable()
export class SubscriptionActivationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptionService: SubscriptionService,
    private readonly invoiceService: InvoiceService,
    private readonly ledger: PaymentLedgerService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  /**
   * Activates a subscription after a verified payment. This is the single
   * entry point for subscription activation from webhooks and manual
   * activation. Idempotent by (provider, providerPaymentId).
   */
  async activateAfterPayment(
    actorId: string,
    dto: {
      providerPaymentId: string;
      provider: string;
      verificationStatus: PaymentVerificationStatus;
      invoiceId?: string;
      subscriptionId?: string;
      trialActivation?: boolean;
      contractReference?: string;
    },
  ): Promise<ActivationResult> {
    const {
      providerPaymentId,
      provider,
      verificationStatus,
      invoiceId,
      trialActivation = false,
      contractReference,
    } = dto;

    let inputSubscriptionId: string | undefined = dto.subscriptionId;

    // ---- Idempotency: check if payment already processed ------------------

    const existingPayment = await this.prisma.payment.findFirst({
      where: {
        provider: provider as any,
        providerPaymentId,
      },
    });
    if (existingPayment && existingPayment.status === 'PAID') {
      return {
        subscriptionId: existingPayment.subscriptionId ?? '',
        status: 'ALREADY_ACTIVE',
        activated: false,
        invoiceId: existingPayment.metadata?.invoiceId as string | null,
        paymentId: existingPayment.id,
        reason: 'Payment already processed.',
      };
    }

    // ---- Handle by verification status ------------------------------------

    if (verificationStatus === 'DUPLICATE') {
      return {
        subscriptionId: inputSubscriptionId ?? '',
        status: 'DUPLICATE',
        activated: false,
        invoiceId: null,
        paymentId: null,
        reason: 'Duplicate webhook event, already processed.',
      };
    }

    if (verificationStatus === 'FAILED' || verificationStatus === 'REFUNDED') {
      // Refund: if there was a prior active subscription, cancel it.
      if (inputSubscriptionId) {
        await this.prisma.subscription.update({
          where: { id: inputSubscriptionId },
          data: {
            status: verificationStatus === 'REFUNDED' ? 'CANCELLED' : 'EXPIRED',
            canceledAt: new Date(),
            cancelAtPeriodEnd: true,
          },
        });
      }
      return {
        subscriptionId: inputSubscriptionId ?? '',
        status: verificationStatus === 'REFUNDED' ? 'CANCELLED' : 'EXPIRED',
        activated: false,
        invoiceId: null,
        paymentId: null,
        reason: `Payment ${verificationStatus.toLowerCase()}. Subscription not activated.`,
      };
    }

    if (verificationStatus === 'PENDING') {
      // Pending: create subscription in PAST_DUE with grace period, no activation.
      const subId = inputSubscriptionId ?? await this.createPendingSubscription(
        actorId,
        providerPaymentId,
        provider,
        contractReference,
      );
      return {
        subscriptionId: subId,
        status: 'PAST_DUE',
        activated: false,
        invoiceId: null,
        paymentId: null,
        reason: 'Payment pending. Subscription in grace period.',
      };
    }

    // VERIFIED: activate the subscription.
    if (!inputSubscriptionId) {
      // Find subscription from invoice or create new one.
      let subId = inputSubscriptionId;
      if (invoiceId) {
        const invoice = await this.prisma.invoice.findUnique({
          where: { id: invoiceId },
        });
        if (invoice?.subscriptionId) {
          subId = invoice.subscriptionId;
        }
      }
      if (!subId) {
        throw new BadRequestException(
          'Cannot activate: no subscription ID or invoice provided.',
        );
      }
      inputSubscriptionId = subId;
    }

    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: inputSubscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) {
      throw new NotFoundException('Subscription not found.');
    }

    // Authorization
    if (subscription.organizationId) {
      await this.organizationAccess.requireMembership(
        subscription.organizationId,
        actorId,
      );
    } else if (subscription.userId && subscription.userId !== actorId) {
      throw new ForbiddenException(
        'You do not have permission to activate this subscription.',
      );
    }

    // ---- Activate the subscription ----------------------------------------

    const now = new Date();
    const interval = (subscription.interval ?? 'MONTHLY') as 'MONTHLY' | 'YEARLY';
    const periodEnd =
      interval === 'YEARLY'
        ? new Date(now.getFullYear() + 1, now.getMonth(), now.getDate())
        : new Date(now.getMonth() + 1, now.getDate(), now.getFullYear());

    const updated = await this.prisma.subscription.update({
      where: { id: inputSubscriptionId },
      data: {
        status: SubscriptionStatuses.ACTIVE,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        autoRenew: true,
        cancelAtPeriodEnd: false,
        canceledAt: null,
        gracePeriodEnd: null,
        failedPaymentCount: 0,
        ...(trialActivation ? { status: SubscriptionStatuses.TRIAL } : {}),
        ...(contractReference
          ? { metadata: { ...(subscription.metadata ?? {}), contractReference } }
          : {}),
      },
    });

    // Mark invoice as PAID if provided.
    if (invoiceId) {
      await this.prisma.invoice.update({
        where: { id: invoiceId },
        data: {
          status: 'PAID',
          paidAt: now,
        },
      });
    }

    // Record payment.
    await this.prisma.payment.create({
      data: {
        billingAccountId: subscription.billingAccountId ?? await this.ensureBillingAccountId(
          subscription.userId ?? '',
          subscription.organizationId,
        ),
        subscriptionId: inputSubscriptionId,
        provider: provider as any,
        providerPaymentId,
        amount: Number(subscription.amount),
        currency: subscription.currency,
        status: 'PAID',
        paidAt: now,
        metadata: {
          invoiceId,
          activatedAt: now.toISOString(),
          trialActivation,
          contractReference,
        },
      },
    });

    // Record webhook event as processed.
    if (dto.verificationStatus === 'VERIFIED') {
      await this.ledger.markWebhookEventProcessed(
        providerPaymentId,
        provider as any,
      );
    }

    return {
      subscriptionId: inputSubscriptionId,
      status: updated.status,
      activated: true,
      invoiceId: invoiceId ?? null,
      paymentId: providerPaymentId,
      reason: trialActivation ? 'Trial activated.' : 'Subscription activated after verified payment.',
    };
  }

  /**
   * Handles a renewal webhook. Extends the subscription period and creates
   * a new invoice for the next period.
   */
  async renewSubscription(
    actorId: string,
    subscriptionId: string,
    providerPaymentId: string,
    provider: string,
    amountMinor: number,
    currency: string,
  ): Promise<ActivationResult> {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) {
      throw new NotFoundException('Subscription not found.');
    }

    if (subscription.organizationId) {
      await this.organizationAccess.requireMembership(
        subscription.organizationId,
        actorId,
      );
    } else if (subscription.userId && subscription.userId !== actorId) {
      throw new ForbiddenException(
        'You do not have permission to renew this subscription.',
      );
    }

    const interval = (subscription.interval ?? 'MONTHLY') as 'MONTHLY' | 'YEARLY';
    const now = new Date();
    const currentEnd = new Date(subscription.currentPeriodEnd);
    const base = currentEnd.getTime() > now.getTime() ? currentEnd : now;
    const periodEnd =
      interval === 'YEARLY'
        ? new Date(base.getFullYear() + 1, base.getMonth(), base.getDate())
        : new Date(base.getMonth() + 1, base.getDate(), base.getFullYear());

    const updated = await this.prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: SubscriptionStatuses.ACTIVE,
        currentPeriodStart: base,
        currentPeriodEnd: periodEnd,
        autoRenew: true,
        cancelAtPeriodEnd: false,
      },
    });

    // Create invoice for the new period.
    const invoice = await this.prisma.invoice.create({
      data: {
        billingAccountId: subscription.billingAccountId ?? await this.ensureBillingAccountId(
          subscription.userId ?? '',
          subscription.organizationId,
        ),
        subscriptionId,
        number: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        status: 'PAID',
        amount: amountMinor,
        currency,
        taxAmount: 0,
        totalAmount: amountMinor,
        paidAt: now,
        dueAt: periodEnd,
        metadata: {
          kind: 'RENEWAL',
          subscriptionId,
          plan: subscription.plan,
          providerPaymentId,
          provider,
          periodStart: base.toISOString(),
          periodEnd: periodEnd.toISOString(),
        },
      },
    });

    // Record payment.
    await this.prisma.payment.create({
      data: {
        billingAccountId: subscription.billingAccountId ?? await this.ensureBillingAccountId(
          subscription.userId ?? '',
          subscription.organizationId,
        ),
        subscriptionId,
        provider: provider as any,
        providerPaymentId,
        amount: amountMinor,
        currency,
        status: 'PAID',
        paidAt: now,
        metadata: {
          invoiceId: invoice.id,
          renewal: true,
        },
      },
    });

    return {
      subscriptionId,
      status: updated.status,
      activated: true,
      invoiceId: invoice.id,
      paymentId: providerPaymentId,
      reason: 'Subscription renewed.',
    };
  }

  /**
   * Handles a cancellation webhook or request.
   */
  async cancelSubscription(
    actorId: string,
    subscriptionId: string,
    immediate = false,
  ): Promise<ActivationResult> {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) {
      throw new NotFoundException('Subscription not found.');
    }

    if (subscription.organizationId) {
      await this.organizationAccess.requireMembership(
        subscription.organizationId,
        actorId,
      );
    } else if (subscription.userId && subscription.userId !== actorId) {
      throw new ForbiddenException(
        'You do not have permission to cancel this subscription.',
      );
    }

    const updated = await this.prisma.subscription.update({
      where: { id: subscriptionId },
      data: immediate
        ? {
            status: SubscriptionStatuses.CANCELLED,
            canceledAt: new Date(),
            cancelAtPeriodEnd: true,
          }
        : {
            cancelAtPeriodEnd: true,
            canceledAt: new Date(),
          },
    });

    return {
      subscriptionId,
      status: updated.status,
      activated: false,
      invoiceId: null,
      paymentId: null,
      reason: immediate
        ? 'Subscription cancelled immediately.'
        : 'Subscription will cancel at period end.',
    };
  }

  /**
   * Handles a refund. Reverts subscription status and creates refund record.
   */
  async refundPayment(
    actorId: string,
    paymentId: string,
    amountMinor?: number,
    reason?: string,
  ): Promise<ActivationResult> {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found.');
    }

    const subscription = payment.subscriptionId
      ? (await this.prisma.subscription.findUnique({
          where: { id: payment.subscriptionId },
        })) as Record<string, any> | null
      : null;

    if (subscription?.organizationId) {
      await this.organizationAccess.requireMembership(
        subscription.organizationId,
        actorId,
      );
    } else if (subscription?.userId && subscription.userId !== actorId) {
      throw new ForbiddenException(
        'You do not have permission to refund this payment.',
      );
    }

    const refundAmount = amountMinor ?? Number(payment.amount);

    // Update payment record.
    await this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: 'REFUNDED',
        refundedAt: new Date(),
        refundAmount,
        metadata: {
          ...(payment.metadata ?? {}),
          refundedAt: new Date().toISOString(),
          refundAmount,
          refundReason: reason,
        },
      },
    });

    // Revert subscription if fully refunded.
    if (subscription && refundAmount >= Number(payment.amount)) {
      await this.prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          status: SubscriptionStatuses.CANCELLED,
          canceledAt: new Date(),
          cancelAtPeriodEnd: true,
        },
      });
    }

    return {
      subscriptionId: subscription?.id ?? '',
      status: subscription?.status ?? 'REFUNDED',
      activated: false,
      invoiceId: null,
      paymentId,
      reason: 'Payment refunded.',
    };
  }

  // ---- Private helpers ------------------------------------------------------

  private async createPendingSubscription(
    actorId: string,
    providerPaymentId: string,
    provider: string,
    contractReference?: string,
  ): Promise<string> {
    // Create a minimal pending subscription for pending payments.
    // The caller should provide a plan via the activation flow.
    // For now, create with FREE plan until payment is verified.
    const now = new Date();
    const periodEnd = new Date(now.getMonth() + 1, now.getDate(), now.getFullYear());

    const billingAccount = await this.ensureBillingAccountId(
      actorId,
      undefined,
    );

    const created = await this.prisma.subscription.create({
      data: {
        plan: BillingPlans.FREE,
        status: SubscriptionStatuses.PAST_DUE,
        amount: 0,
        currency: 'IDR',
        interval: 'MONTHLY',
        seats: 1,
        autoRenew: false,
        cancelAtPeriodEnd: false,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        gracePeriodEnd: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        failedPaymentCount: 0,
        user: { connect: { id: actorId } },
        billingAccount: { connect: { id: billingAccount } },
        metadata: {
          providerPaymentId,
          provider,
          contractReference,
          pendingActivation: true,
        },
      },
    });

    return created.id;
  }

  private async ensureBillingAccountId(
    userId: string,
    organizationId?: string,
  ): Promise<string> {
    const where = organizationId ? { organizationId } : { ownerId: userId };
    const existing = await this.prisma.billingAccount.findFirst({ where });
    if (existing) return existing.id;

    const created = await this.prisma.billingAccount.create({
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
    return created.id;
  }
}
