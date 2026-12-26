import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { PricingService } from '../pricing/pricing.service.js';

export type BillingIntervalValue = 'MONTHLY' | 'YEARLY';
export type ProrationModeValue = 'PRORATE' | 'FULL' | 'NONE';
export type PlanChangeTimingValue = 'IMMEDIATE' | 'NEXT_PERIOD';

export interface CreateSubscriptionInput {
  userId?: string;
  organizationId?: string;
  plan: string;
  interval?: BillingIntervalValue;
  currency?: string;
  trialDays?: number;
  amountMinor?: number;
  autoRenew?: boolean;
  /** The acting user (for org subscriptions the caller must be a member). */
  actorId?: string;
}

export interface ChangePlanInput {
  subscriptionId: string;
  toPlan: string;
  timing?: PlanChangeTimingValue;
  proration?: ProrationModeValue;
  effectiveDate?: string;
  actorId: string;
}

export interface PurchaseAddOnInput {
  subscriptionId: string;
  addOnKey: string;
  quantity?: number;
  actorId: string;
}

export interface ProrationPreview {
  currency: string;
  fromPlan: string;
  toPlan: string;
  fromAmountMinor: number;
  toAmountMinor: number;
  prorationAmountMinor: number;
  creditMinor: number;
  chargeMinor: number;
  timing: PlanChangeTimingValue;
  proration: ProrationModeValue;
  effectiveDate: string;
}

/**
 * Default grace period (days) applied after a failed payment before the
 * subscription expires.
 */
const GRACE_PERIOD_DAYS_DEFAULT = 7;

/**
 * Valid subscription lifecycle transitions. A subscription can only move
 * between the listed states directly; anything else must go through an
 * intermediate state. CANCELLED and EXPIRED are terminal for direct
 * transitions and must be renewed instead.
 */
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  TRIAL: ['ACTIVE', 'PAST_DUE', 'CANCELLED', 'EXPIRED'],
  ACTIVE: ['PAST_DUE', 'CANCELLED', 'SUSPENDED'],
  PAST_DUE: ['ACTIVE', 'SUSPENDED', 'CANCELLED', 'EXPIRED'],
  SUSPENDED: ['ACTIVE', 'CANCELLED', 'EXPIRED'],
  CANCELLED: [],
  EXPIRED: [],
};

/**
 * SubscriptionService owns the subscription lifecycle (Phase 3): creation for
 * individuals and organizations, monthly/annual billing, trials, renewals,
 * cancellation, expiry, grace/past-due, suspension, reactivation, plan
 * upgrades/downgrades with configurable effective-date and proration policies,
 * and add-on purchases. Prices are resolved from the DB-backed pricing catalog
 * (never hardcoded).
 */
@Injectable()
export class SubscriptionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
    private readonly pricing: PricingService,
  ) {}

  // ---- Reads ---------------------------------------------------------------

  async getSubscription(userId: string, organizationId?: string) {
    const subscription = await this.resolveOwnedSubscription(
      userId,
      organizationId,
    );
    return this.hydrate(subscription);
  }

  async listPlanChanges(subscriptionId: string, userId: string) {
    await this.authorizeById(subscriptionId, userId);
    return this.prisma.subscriptionPlanChange.findMany({
      where: { subscriptionId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listAddOns(subscriptionId: string, userId: string) {
    await this.authorizeById(subscriptionId, userId);
    return this.prisma.subscriptionAddOn.findMany({
      where: { subscriptionId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ---- Lifecycle -----------------------------------------------------------

  async createSubscription(input: CreateSubscriptionInput) {
    const { userId, organizationId, plan } = input;
    if ((userId && organizationId) || (!userId && !organizationId)) {
      throw new BadRequestException(
        'Exactly one of userId or organizationId must be provided.',
      );
    }
    if (organizationId) {
      await this.organizationAccess.requireMembership(
        organizationId,
        input.actorId ?? userId ?? '',
      );
    }

    const interval = input.interval ?? 'MONTHLY';
    const currency = (input.currency ?? 'IDR').toUpperCase();
    const amountMinor =
      input.amountMinor ??
      (await this.resolveAmountMinor(plan, currency, interval));

    const now = new Date();
    const trialDays = input.trialDays ?? 0;
    const status = trialDays > 0 ? 'TRIAL' : 'ACTIVE';
    const trialStart = trialDays > 0 ? now : null;
    const trialEnd = trialDays > 0 ? addDays(now, trialDays) : null;
    const periodEnd = trialDays > 0 ? addDays(now, trialDays) : addInterval(now, interval);

    const data = {
      plan,
      status,
      amount: amountMinor,
      currency,
      interval,
      seats: 1,
      autoRenew: input.autoRenew ?? true,
      cancelAtPeriodEnd: false,
      trialStart,
      trialEnd,
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      ...(userId ? { user: { connect: { id: userId } } } : {}),
      ...(organizationId
        ? { organization: { connect: { id: organizationId } } }
        : {}),
    };

    const saved = organizationId
      ? await this.prisma.subscription.upsert({
          where: { organizationId },
          create: data,
          update: data,
        })
      : await this.prisma.subscription.upsert({
          where: { userId },
          create: data,
          update: data,
        });

    return this.hydrate(saved);
  }

  /**
   * Upgrades or downgrades a plan. For IMMEDIATE changes the proration policy
   * (PRORATE / FULL / NONE) determines the charge; NEXT_PERIOD changes are
   * recorded as PENDING and applied on the next renewal.
   */
  async changePlan(input: ChangePlanInput) {
    const timing = input.timing ?? 'IMMEDIATE';
    const proration = input.proration ?? 'PRORATE';

    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: input.subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    await this.authorize(subscription, input.actorId);

    const fromPlan = subscription.plan as string;
    if (fromPlan === input.toPlan) {
      throw new BadRequestException('Subscription is already on this plan.');
    }

    const interval = (subscription.interval ?? 'MONTHLY') as BillingIntervalValue;
    const currency = (subscription.currency ?? 'IDR') as string;
    const now = new Date();
    const periodStart = new Date(subscription.currentPeriodStart);
    const periodEnd = new Date(subscription.currentPeriodEnd);

    const toAmountMinor = await this.resolveAmountMinor(
      input.toPlan,
      currency,
      interval,
    );
    const fromAmountMinor = Number(subscription.amount ?? 0);

    let prorationAmountMinor = 0;
    if (timing === 'IMMEDIATE') {
      prorationAmountMinor = this.computeProration(
        fromAmountMinor,
        toAmountMinor,
        periodStart,
        periodEnd,
        now,
        proration,
      );
    }

    const effectiveDate =
      timing === 'NEXT_PERIOD'
        ? periodEnd
        : input.effectiveDate
          ? new Date(input.effectiveDate)
          : now;

    const change = await this.prisma.subscriptionPlanChange.create({
      data: {
        subscriptionId: subscription.id,
        fromPlan: fromPlan as any,
        toPlan: input.toPlan as any,
        timing: timing as any,
        proration: proration as any,
        effectiveDate,
        amountMinor: prorationAmountMinor,
        currency,
        status: timing === 'IMMEDIATE' ? 'APPLIED' : 'PENDING',
        createdBy: input.actorId,
      },
    });

    if (timing === 'IMMEDIATE') {
      await this.prisma.subscription.update({
        where: { id: subscription.id },
        data: { plan: input.toPlan as any, amount: toAmountMinor },
      });
    }

    return {
      change,
      prorationPreview: {
        currency,
        fromPlan,
        toPlan: input.toPlan,
        fromAmountMinor,
        toAmountMinor,
        prorationAmountMinor,
        creditMinor: Math.max(0, -prorationAmountMinor),
        chargeMinor: Math.max(0, prorationAmountMinor),
        timing,
        proration,
        effectiveDate: effectiveDate.toISOString(),
      } as ProrationPreview,
    };
  }

  async previewPlanChange(
    subscriptionId: string,
    toPlan: string,
    proration: ProrationModeValue,
    userId: string,
  ): Promise<ProrationPreview> {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    await this.authorize(subscription, userId);

    const interval = (subscription.interval ?? 'MONTHLY') as BillingIntervalValue;
    const currency = (subscription.currency ?? 'IDR') as string;
    const now = new Date();
    const periodStart = new Date(subscription.currentPeriodStart);
    const periodEnd = new Date(subscription.currentPeriodEnd);
    const toAmountMinor = await this.resolveAmountMinor(toPlan, currency, interval);
    const fromAmountMinor = Number(subscription.amount ?? 0);
    const prorationAmountMinor = this.computeProration(
      fromAmountMinor,
      toAmountMinor,
      periodStart,
      periodEnd,
      now,
      proration,
    );

    return {
      currency,
      fromPlan: subscription.plan as string,
      toPlan,
      fromAmountMinor,
      toAmountMinor,
      prorationAmountMinor,
      creditMinor: Math.max(0, -prorationAmountMinor),
      chargeMinor: Math.max(0, prorationAmountMinor),
      timing: 'IMMEDIATE',
      proration,
      effectiveDate: now.toISOString(),
    };
  }

  async renewSubscription(subscriptionId: string, userId: string) {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    await this.authorize(subscription, userId);

    const interval = (subscription.interval ?? 'MONTHLY') as BillingIntervalValue;
    const now = new Date();
    const currentEnd = new Date(subscription.currentPeriodEnd);
    const base = currentEnd.getTime() > now.getTime() ? currentEnd : now;
    const newPeriodEnd = addInterval(base, interval);

    // Apply any pending NEXT_PERIOD plan changes.
    const pending = (await this.prisma.subscriptionPlanChange.findFirst({
      where: { subscriptionId, status: 'PENDING', timing: 'NEXT_PERIOD' },
      orderBy: { createdAt: 'desc' },
    })) as Record<string, any> | null;

    let updateData: Record<string, unknown> = {
      currentPeriodStart: base,
      currentPeriodEnd: newPeriodEnd,
      status: 'ACTIVE',
    };

    if (pending) {
      const toAmountMinor = await this.resolveAmountMinor(
        pending.toPlan as string,
        subscription.currency ?? 'IDR',
        interval,
      );
      updateData = { ...updateData, plan: pending.toPlan, amount: toAmountMinor };
      await this.prisma.subscriptionPlanChange.update({
        where: { id: pending.id },
        data: { status: 'APPLIED', effectiveDate: base },
      });
    }

    const saved = await this.prisma.subscription.update({
      where: { id: subscription.id },
      data: updateData as any,
    });

    await this.resetUsage(subscription.id);
    return this.hydrate(saved);
  }

  async cancelSubscription(
    subscriptionId: string,
    userId: string,
    immediate = false,
  ) {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    await this.authorize(subscription, userId);

    const saved = await this.prisma.subscription.update({
      where: { id: subscription.id },
      data: immediate
        ? { status: 'CANCELLED', canceledAt: new Date(), cancelAtPeriodEnd: true }
        : { cancelAtPeriodEnd: true, canceledAt: new Date() },
    });
    return this.hydrate(saved);
  }

  async expireSubscription(subscriptionId: string, userId: string) {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    await this.authorize(subscription, userId);

    const saved = await this.prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: 'EXPIRED' },
    });
    return this.hydrate(saved);
  }

  async suspendSubscription(subscriptionId: string, userId: string) {
    return this.setStatus(subscriptionId, userId, 'SUSPENDED');
  }

  async reactivateSubscription(subscriptionId: string, userId: string) {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    await this.authorize(subscription, userId);
    if (subscription.status === 'EXPIRED' || subscription.status === 'CANCELLED') {
      throw new BadRequestException(
        'An expired or cancelled subscription must be renewed, not reactivated.',
      );
    }
    return this.setStatus(subscriptionId, userId, 'ACTIVE');
  }

  async markPastDue(subscriptionId: string, userId: string) {
    return this.setStatus(subscriptionId, userId, 'PAST_DUE');
  }

  /** Failed payment: move to PAST_DUE, disable auto-renew, and start a grace period. */
  async recordFailedPayment(subscriptionId: string, userId: string) {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    await this.authorize(subscription, userId);
    const now = new Date();
    const graceEnd = addDays(now, GRACE_PERIOD_DAYS_DEFAULT);
    const saved = await this.prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        status: 'PAST_DUE',
        autoRenew: false,
        failedPaymentCount: { increment: 1 },
        gracePeriodEnd: graceEnd,
      },
    });
    return this.hydrate(saved);
  }

  /**
   * Explicitly place a PAST_DUE subscription into a grace period by setting
   * (or extending) its grace period end date.
   */
  async enterGracePeriod(
    subscriptionId: string,
    userId: string,
    graceDays?: number,
  ) {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    await this.authorize(subscription, userId);
    const current = subscription.status as string;
    if (current !== 'PAST_DUE') {
      throw new BadRequestException(
        'Grace period can only be entered from PAST_DUE.',
      );
    }
    const now = new Date();
    const days = graceDays ?? GRACE_PERIOD_DAYS_DEFAULT;
    const saved = await this.prisma.subscription.update({
      where: { id: subscription.id },
      data: { gracePeriodEnd: addDays(now, days) },
    });
    return this.hydrate(saved);
  }

  /**
   * Batch job: expire every PAST_DUE subscription whose grace period has
   * elapsed. Data is preserved; access becomes read-only. When organizationId
   * is provided, only subscriptions belonging to that organization are expired,
   * providing tenant isolation for multi-tenant batch execution.
   */
  async expireGracePeriodSubscriptions(organizationId?: string) {
    const now = new Date();
    const overdue = await this.prisma.subscription.findMany({
      where: {
        status: 'PAST_DUE',
        gracePeriodEnd: { lt: now },
        ...(organizationId ? { organizationId } : {}),
      },
    });
    const results = [];
    for (const sub of overdue) {
      results.push(
        await this.prisma.subscription.update({
          where: { id: sub.id },
          data: { status: 'EXPIRED' },
        }),
      );
    }
    return {
      expired: results.length,
      expiredSubscriptionIds: results.map((r) => r.id),
    };
  }

  // ---- Add-ons -------------------------------------------------------------

  async purchaseAddOn(input: PurchaseAddOnInput) {
    const quantity = input.quantity ?? 1;
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new BadRequestException('Add-on quantity must be a positive integer.');
    }
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: input.subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    await this.authorize(subscription, input.actorId);

    const addOn = (await this.prisma.addOn.findUnique({
      where: { key: input.addOnKey },
    })) as Record<string, any> | null;
    if (!addOn || !addOn.isActive) {
      throw new BadRequestException('Add-on is not available for purchase.');
    }
    if (addOn.maxQuantity && quantity > addOn.maxQuantity) {
      throw new BadRequestException(
        `Add-on quantity exceeds the maximum of ${addOn.maxQuantity}.`,
      );
    }

    const amountMinor = Number(addOn.amount) * quantity;

    return this.prisma.subscriptionAddOn.create({
      data: {
        subscriptionId: subscription.id,
        addOnId: addOn.id,
        quantity,
        amountMinor,
        currency: addOn.currency ?? 'IDR',
        status: 'ACTIVE',
      },
    });
  }

  async cancelAddOn(subscriptionAddOnId: string, userId: string) {
    const addOn = (await this.prisma.subscriptionAddOn.findUnique({
      where: { id: subscriptionAddOnId },
    })) as Record<string, any> | null;
    if (!addOn) throw new NotFoundException('Subscription add-on not found.');
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: addOn.subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    await this.authorize(subscription, userId);

    return this.prisma.subscriptionAddOn.update({
      where: { id: subscriptionAddOnId },
      data: { status: 'CANCELLED' },
    });
  }

  // ---- Helpers -------------------------------------------------------------

  private async setStatus(
    subscriptionId: string,
    userId: string,
    status: string,
  ) {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    await this.authorize(subscription, userId);
    this.validateTransition(subscription.status as string, status);
    const saved = await this.prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: status as any },
    });
    return this.hydrate(saved);
  }

  /**
   * Validates that a direct lifecycle transition is permitted. Throws when the
   * target state is unreachable from the current state without an intermediate
   * step (e.g. ACTIVE -> EXPIRED must pass through PAST_DUE).
   */
  private validateTransition(fromStatus: string, toStatus: string): void {
    if (fromStatus === toStatus) return;
    const allowed = ALLOWED_TRANSITIONS[fromStatus] ?? [];
    if (!allowed.includes(toStatus)) {
      throw new BadRequestException(
        `Invalid subscription status transition: ${fromStatus} -> ${toStatus}.`,
      );
    }
  }

  /**
   * Directly transitions a subscription to a new lifecycle state, enforcing
   * the allowed transition rules. Used by admins and automated flows.
   */
  async transitionTo(
    subscriptionId: string,
    userId: string,
    targetStatus: string,
  ) {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    await this.authorize(subscription, userId);
    this.validateTransition(subscription.status as string, targetStatus);
    const saved = await this.prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: targetStatus as any },
    });
    return this.hydrate(saved);
  }

  private async resolveAmountMinor(
    plan: string,
    currency: string,
    interval: BillingIntervalValue,
  ): Promise<number> {
    const effective = await this.pricing.getEffectivePriceByKey(
      plan,
      currency,
      interval,
    );
    if (effective) return Number(effective.amount);
    // FREE has no price rows; treat as zero. Other plans without a published
    // price are rejected so no silent free upgrade happens.
    if (plan === 'FREE') return 0;
    throw new BadRequestException(
      `No published price for plan ${plan} in ${currency}/${interval}.`,
    );
  }

  private computeProration(
    fromAmountMinor: number,
    toAmountMinor: number,
    periodStart: Date,
    periodEnd: Date,
    now: Date,
    proration: ProrationModeValue,
  ): number {
    if (proration === 'NONE') return 0;
    if (proration === 'FULL') return toAmountMinor;

    const totalMs = periodEnd.getTime() - periodStart.getTime();
    if (totalMs <= 0) return 0;
    const remainingMs = Math.max(
      0,
      periodEnd.getTime() - Math.max(now.getTime(), periodStart.getTime()),
    );
    const ratio = remainingMs / totalMs;

    const credit = Math.round(fromAmountMinor * ratio);
    const charge = Math.round(toAmountMinor * ratio);
    return charge - credit;
  }

  private async resetUsage(subscriptionId: string) {
    const now = new Date();
    const next = addInterval(now, 'MONTHLY');
    await this.prisma.usageCounter.updateMany({
      where: { subscriptionId, periodEnd: { lt: now } },
      data: { value: 0, periodStart: now, periodEnd: next },
    });
  }

  private async resolveOwnedSubscription(userId: string, organizationId?: string) {
    if (organizationId) {
      await this.organizationAccess.requireMembership(organizationId, userId);
      return this.prisma.subscription.findUnique({ where: { organizationId } });
    }
    return this.prisma.subscription.findUnique({ where: { userId } });
  }

  private async authorizeById(subscriptionId: string, userId: string) {
    const subscription = (await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    })) as Record<string, any> | null;
    if (!subscription) throw new NotFoundException('Subscription not found.');
    await this.authorize(subscription, userId);
    return subscription;
  }

  /**
   * A subscription is writable by a member of its organization, or by the
   * owning user. Platform admins do not get automatic write access to a
   * customer subscription.
   */
  private async authorize(subscription: Record<string, any>, userId: string) {
    if (subscription.organizationId) {
      await this.organizationAccess.requireMembership(
        subscription.organizationId,
        userId,
      );
      return;
    }
    if (subscription.userId && subscription.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to manage this subscription.',
      );
    }
  }

  private async hydrate(subscription: Record<string, any> | null): Promise<any> {
    if (!subscription) return null;
    const [addOns, planChanges] = await Promise.all([
      this.prisma.subscriptionAddOn.findMany({
        where: { subscriptionId: subscription.id },
      }),
      this.prisma.subscriptionPlanChange.findMany({
        where: { subscriptionId: subscription.id },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return {
      ...subscription,
      amountMinor: Number(subscription.amount),
      nextBillingDate: subscription.currentPeriodEnd,
      gracePeriodEnd: subscription.gracePeriodEnd,
      inGracePeriod: Boolean(
        subscription.status === 'PAST_DUE' &&
          subscription.gracePeriodEnd &&
          new Date(subscription.gracePeriodEnd) > new Date()
      ),
      addOns: addOns as Array<Record<string, unknown>>,
      planChanges: planChanges as Array<Record<string, unknown>>,
      pendingPlanChange:
        (planChanges as Array<Record<string, unknown>>).find(
          (c) => c.status === 'PENDING',
        ) ?? null,
    };
  }
}

function addInterval(date: Date, interval: BillingIntervalValue): Date {
  const d = new Date(date);
  if (interval === 'YEARLY') {
    d.setFullYear(d.getFullYear() + 1);
  } else {
    d.setMonth(d.getMonth() + 1);
  }
  return d;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}