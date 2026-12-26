import { BadRequestException, Injectable } from '@nestjs/common';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PricingService } from '../pricing/pricing.service.js';
import {
  BillingPlans,
  calculatePlanQuote,
  PLAN_DEFINITIONS,
  SubscriptionStatuses,
  type BillingFeature,
  type BillingPlan,
  type SubscriptionRecord,
  type SubscriptionStatus,
} from './billing.types.js';

export type CreateSubscriptionInput = {
  userId?: string;
  organizationId?: string;
  plan: BillingPlan;
  status?: SubscriptionStatus;
  areaHectares?: number;
  tx?: { subscription: { upsert: any } };
};

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
    private readonly pricing?: PricingService,
  ) {}

  getPlans() {
    return Object.values(BillingPlans).map((plan) => PLAN_DEFINITIONS[plan]);
  }

  getQuote(plan: BillingPlan, areaHectares?: number) {
    return calculatePlanQuote(plan, areaHectares);
  }

  async getSubscription(
    userId: string,
    organizationId?: string,
  ): Promise<SubscriptionRecord> {
    const subscription = organizationId
      ? await this.getOrganizationSubscription(userId, organizationId)
      : await this.prisma.subscription.findUnique({ where: { userId } });

    if (!subscription) {
      const now = new Date();
      return {
        userId: organizationId ? undefined : userId,
        organizationId,
        plan: BillingPlans.FREE,
        status: SubscriptionStatuses.ACTIVE,
        features: PLAN_DEFINITIONS[BillingPlans.FREE].features,
        nextBillingDate: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
    }

    const plan = subscription.plan as BillingPlan;
    return {
      id: subscription.id,
      userId: subscription.userId ?? undefined,
      organizationId: subscription.organizationId ?? undefined,
      plan,
      status: subscription.status as SubscriptionStatus,
      features: PLAN_DEFINITIONS[plan].features,
      nextBillingDate: new Date(subscription.currentPeriodEnd).toISOString(),
      areaHectares:
        subscription.areaHectares === null || subscription.areaHectares === undefined
          ? undefined
          : Number(subscription.areaHectares),
      createdAt: new Date(subscription.createdAt).toISOString(),
      updatedAt: new Date(subscription.updatedAt).toISOString(),
    };
  }

  private async getOrganizationSubscription(userId: string, organizationId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);
    return this.prisma.subscription.findUnique({ where: { organizationId } });
  }

  async createSubscription({
    userId,
    organizationId,
    plan,
    status = SubscriptionStatuses.ACTIVE,
    areaHectares,
    tx,
  }: CreateSubscriptionInput & { tx?: { subscription: { upsert: any } } }): Promise<SubscriptionRecord> {
    const isOrganizationPlan = plan === BillingPlans.ENTERPRISE;
    if (
      isOrganizationPlan
        ? !organizationId || userId
        : !userId || organizationId
    ) {
      throw new BadRequestException(
        'Subscription owner must match the selected individual or organization plan.',
      );
    }

    const prisma = tx ?? this.prisma;

    if (isOrganizationPlan) {
      const amount = await this.resolvePlanAmountMinor(plan, 'IDR', areaHectares);
      const currency = 'IDR';
      const now = new Date();
      const saved = await prisma.subscription.upsert({
        where: { organizationId },
        create: {
          organization: { connect: { id: organizationId } },
          plan,
          status,
          amount,
          currency,
          areaHectares,
          currentPeriodStart: now,
          currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        },
        update: {
          plan,
          status,
          amount,
          currency,
          areaHectares,
          currentPeriodStart: now,
          currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        },
      });
      return this.toSubscriptionRecord(saved);
    }

    const amount = await this.resolvePlanAmountMinor(plan, 'IDR');
    const currency = 'IDR';
    const now = new Date();
    const saved = await prisma.subscription.upsert({
      where: { userId },
      create: {
        user: { connect: { id: userId } },
        plan,
        status,
        amount,
        currency,
        currentPeriodStart: now,
        currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
      },
      update: {
        plan,
        status,
        amount,
        currency,
        currentPeriodStart: now,
        currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
      },
    });
    return this.toSubscriptionRecord(saved);
  }

  async hasFeatureAccess(
    userId: string,
    feature: BillingFeature,
    organizationId?: string,
  ) {
    const subscription = await this.getSubscription(userId, organizationId);
    return (
      subscription.status === SubscriptionStatuses.ACTIVE &&
      (subscription.plan === BillingPlans.FREE ||
        new Date(subscription.nextBillingDate).getTime() > Date.now()) &&
      subscription.features.includes(feature)
    );
  }

  async getFeatureAccess(
    userId: string,
    feature: BillingFeature,
    organizationId?: string,
  ) {
    const subscription = await this.getSubscription(userId, organizationId);
    const allowed =
      subscription.status === SubscriptionStatuses.ACTIVE &&
      (subscription.plan === BillingPlans.FREE ||
        new Date(subscription.nextBillingDate).getTime() > Date.now()) &&
      subscription.features.includes(feature);
    const requiredPlan = this.findRequiredPlan(feature);

    return {
      userId: organizationId ? undefined : userId,
      organizationId,
      feature,
      plan: subscription.plan,
      status: subscription.status,
      allowed,
      requiredPlan,
      message: allowed
        ? 'Feature is enabled for the current plan.'
        : 'Feature is locked behind a higher paid plan.',
    };
  }

  private toSubscriptionRecord(subscription: any): SubscriptionRecord {
    const plan = subscription.plan as BillingPlan;
    return {
      id: subscription.id,
      userId: subscription.userId ?? undefined,
      organizationId: subscription.organizationId ?? undefined,
      plan,
      status: subscription.status as SubscriptionStatus,
      features: PLAN_DEFINITIONS[plan].features,
      nextBillingDate: new Date(subscription.currentPeriodEnd).toISOString(),
      areaHectares:
        subscription.areaHectares === null || subscription.areaHectares === undefined
          ? undefined
          : Number(subscription.areaHectares),
      createdAt: new Date(subscription.createdAt).toISOString(),
      updatedAt: new Date(subscription.updatedAt).toISOString(),
    };
  }

  private findRequiredPlan(feature: BillingFeature): BillingPlan {
    for (const [planKey, definition] of Object.entries(PLAN_DEFINITIONS) as [
      BillingPlan,
      (typeof PLAN_DEFINITIONS)[BillingPlan],
    ][]) {
      if (definition.features.includes(feature)) {
        return planKey;
      }
    }

    return BillingPlans.FREE;
  }

  /**
   * Resolves the chargeable amount (base plan price plus any area surcharge)
   * in minor units. Prefers the DB-backed pricing catalog; falls back to the
   * plan definition reference price only when the pricing service is not wired
   * in. FREE plans always resolve to 0.
   */
  private async resolvePlanAmountMinor(
    plan: BillingPlan,
    currency: string,
    areaHectares?: number,
  ): Promise<number> {
    const quote = calculatePlanQuote(plan, areaHectares);
    let baseAmountMinor: number;
    if (this.pricing) {
      const price = await this.pricing.getEffectivePriceByKey(
        plan,
        currency,
        'MONTHLY',
      );
      if (price) {
        baseAmountMinor = Number(price.amount);
      } else if (plan !== BillingPlans.FREE) {
        throw new BadRequestException(
          `No published price for plan ${plan} in ${currency}/MONTHLY.`,
        );
      } else {
        baseAmountMinor = 0;
      }
    } else {
      baseAmountMinor = quote.baseAmount;
    }
    return baseAmountMinor + Math.max(0, quote.amount - quote.baseAmount);
  }
}
