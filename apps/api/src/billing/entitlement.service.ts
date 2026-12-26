import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import {
  EntitlementCheck,
  EntitlementKeys,
  EntitlementKey,
  EntitlementResolution,
  UsageReservation,
} from './entitlement.types.js';
import {
  BillingPlans,
  BillingFeatures,
  type BillingPlan,
  type BillingFeature,
} from './billing.types.js';

const DEFAULT_LIMITS: Record<EntitlementKey, { limit: number | null }> = {
  [EntitlementKeys.FARMS_MAX_COUNT]: { limit: 10 },
  [EntitlementKeys.FIELDS_MAX_COUNT]: { limit: 50 },
  [EntitlementKeys.ORGANIZATION_MAX_MEMBERS]: { limit: 5 },
  [EntitlementKeys.GIS_BASIC]: { limit: null },
  [EntitlementKeys.GIS_ADVANCED]: { limit: null },
  [EntitlementKeys.SATELLITE_IMAGERY]: { limit: null },
  [EntitlementKeys.SATELLITE_PROCESSING_QUOTA]: { limit: 100 },
  [EntitlementKeys.NDVI_ANALYTICS]: { limit: null },
  [EntitlementKeys.AI_RECOMMENDATIONS]: { limit: null },
  [EntitlementKeys.REPORTS_ADVANCED]: { limit: null },
  [EntitlementKeys.STORAGE_MAX_GB]: { limit: 5 },
  [EntitlementKeys.API_ACCESS]: { limit: null },
  [EntitlementKeys.FINANCE_BANKING]: { limit: null },
  [EntitlementKeys.FINANCE_RECONCILIATION]: { limit: null },
  [EntitlementKeys.FINANCE_MULTI_CURRENCY]: { limit: null },
  [EntitlementKeys.FINANCE_CRYPTO]: { limit: null },
  [EntitlementKeys.FINANCE_AI]: { limit: null },
  [EntitlementKeys.FINANCE_ACCOUNTS_MAX_COUNT]: { limit: 1 },
  [EntitlementKeys.AI_CREDITS]: { limit: 100 },
};

const PLAN_ENTITLEMENTS: Record<BillingPlan, EntitlementKey[]> = {
  [BillingPlans.FREE]: [
    EntitlementKeys.GIS_BASIC,
    EntitlementKeys.STORAGE_MAX_GB,
    EntitlementKeys.FARMS_MAX_COUNT,
    EntitlementKeys.FIELDS_MAX_COUNT,
  ],
  [BillingPlans.PRO]: [
    EntitlementKeys.GIS_BASIC,
    EntitlementKeys.GIS_ADVANCED,
    EntitlementKeys.SATELLITE_IMAGERY,
    EntitlementKeys.SATELLITE_PROCESSING_QUOTA,
    EntitlementKeys.NDVI_ANALYTICS,
    EntitlementKeys.AI_RECOMMENDATIONS,
    EntitlementKeys.REPORTS_ADVANCED,
    EntitlementKeys.STORAGE_MAX_GB,
    EntitlementKeys.API_ACCESS,
    EntitlementKeys.FARMS_MAX_COUNT,
    EntitlementKeys.FIELDS_MAX_COUNT,
    EntitlementKeys.FINANCE_BANKING,
    EntitlementKeys.FINANCE_AI,
    EntitlementKeys.FINANCE_ACCOUNTS_MAX_COUNT,
    EntitlementKeys.AI_CREDITS,
  ],
  [BillingPlans.ENTERPRISE]: [
    EntitlementKeys.GIS_BASIC,
    EntitlementKeys.GIS_ADVANCED,
    EntitlementKeys.SATELLITE_IMAGERY,
    EntitlementKeys.SATELLITE_PROCESSING_QUOTA,
    EntitlementKeys.NDVI_ANALYTICS,
    EntitlementKeys.AI_RECOMMENDATIONS,
    EntitlementKeys.REPORTS_ADVANCED,
    EntitlementKeys.STORAGE_MAX_GB,
    EntitlementKeys.API_ACCESS,
    EntitlementKeys.FARMS_MAX_COUNT,
    EntitlementKeys.FIELDS_MAX_COUNT,
    EntitlementKeys.FINANCE_BANKING,
    EntitlementKeys.FINANCE_RECONCILIATION,
    EntitlementKeys.FINANCE_MULTI_CURRENCY,
    EntitlementKeys.FINANCE_CRYPTO,
    EntitlementKeys.FINANCE_AI,
    EntitlementKeys.FINANCE_ACCOUNTS_MAX_COUNT,
    EntitlementKeys.AI_CREDITS,
  ],
};

const PLAN_LIMITS: Record<BillingPlan, Partial<Record<EntitlementKey, number>>> = {
  [BillingPlans.FREE]: {
    [EntitlementKeys.FARMS_MAX_COUNT]: 3,
    [EntitlementKeys.FIELDS_MAX_COUNT]: 20,
    [EntitlementKeys.ORGANIZATION_MAX_MEMBERS]: 1,
    [EntitlementKeys.SATELLITE_PROCESSING_QUOTA]: 0,
    [EntitlementKeys.STORAGE_MAX_GB]: 1,
  },
  [BillingPlans.PRO]: {
    [EntitlementKeys.FARMS_MAX_COUNT]: 25,
    [EntitlementKeys.FIELDS_MAX_COUNT]: 500,
    [EntitlementKeys.ORGANIZATION_MAX_MEMBERS]: 1,
    [EntitlementKeys.SATELLITE_PROCESSING_QUOTA]: 100,
    [EntitlementKeys.STORAGE_MAX_GB]: 10,
    [EntitlementKeys.FINANCE_ACCOUNTS_MAX_COUNT]: 1,
    [EntitlementKeys.AI_CREDITS]: 100,
  },
  [BillingPlans.ENTERPRISE]: {
    [EntitlementKeys.FARMS_MAX_COUNT]: 500,
    [EntitlementKeys.FIELDS_MAX_COUNT]: 5000,
    [EntitlementKeys.ORGANIZATION_MAX_MEMBERS]: 100,
    [EntitlementKeys.SATELLITE_PROCESSING_QUOTA]: 10000,
    [EntitlementKeys.STORAGE_MAX_GB]: 1000,
    [EntitlementKeys.FINANCE_ACCOUNTS_MAX_COUNT]: 10,
    [EntitlementKeys.AI_CREDITS]: 10000,
  },
};

/**
 * Phase D §5: usage quota bonus granted per active add-on purchase. When an
 * add-on is purchased, the corresponding metric limit is raised by this bonus
 * so entitlement checks reflect the expanded allowance. Cancelling an add-on
 * removes the bonus on the next entitlement calculation (data is preserved,
 * access is recalculated, never destroyed).
 */
export const ADDON_QUOTA_BONUS: Record<string, {
  metric: string;
  bonus: number;
}> = {
  additional_farms: { metric: 'farms.count', bonus: 5 },
  additional_fields: { metric: 'fields.count', bonus: 10 },
  additional_storage: { metric: 'storage.gb', bonus: 10 },
  ai_credits: { metric: 'ai.credits', bonus: 1000 },
  satellite_processing_quota: { metric: 'satellite.processing', bonus: 1000 },
  advanced_ai_analytics: { metric: 'ai.credits', bonus: 500 },
  crop_prediction: { metric: 'ai.credits', bonus: 300 },
};

@Injectable()
export class EntitlementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  private async resolveSubscription(
    userId: string,
    organizationId?: string,
  ) {
    if (organizationId) {
      await this.organizationAccess.requireMembership(organizationId, userId);
      return this.prisma.subscription.findUnique({
        where: { organizationId },
      });
    }
    return this.prisma.subscription.findUnique({ where: { userId } });
  }

  async checkEntitlements(
    userId: string,
    organizationId?: string,
  ): Promise<EntitlementResolution> {
    const subscription = await this.resolveSubscription(userId, organizationId);

    if (!subscription) {
      return this.emptyResolution(userId, organizationId, BillingPlans.FREE);
    }

    const plan = subscription.plan as BillingPlan;
    const status = subscription.status as string;
    const now = new Date();

    const isActive =
      status === 'ACTIVE' ||
      (status === 'TRIAL' && subscription.trialEnd &&
        new Date(subscription.trialEnd) > now) ||
      (status === 'PAST_DUE' && subscription.currentPeriodEnd &&
        new Date(subscription.currentPeriodEnd) > now);

    const entitlementKeys = PLAN_ENTITLEMENTS[plan] ?? [];
    const planLimits = PLAN_LIMITS[plan] ?? {};

    const checks: EntitlementCheck[] = [];

    for (const key of entitlementKeys) {
      const limit = planLimits[key] ?? DEFAULT_LIMITS[key].limit;
      let currentUsage = 0;

      if (key === EntitlementKeys.FARMS_MAX_COUNT) {
        currentUsage = await this.prisma.farm.count({
          where: organizationId
            ? { organizationId }
            : { userId },
        });
      } else if (key === EntitlementKeys.FIELDS_MAX_COUNT) {
        currentUsage = await this.prisma.field.count({
          where: organizationId
            ? { farm: { organizationId } }
            : { farm: { userId } },
        });
      } else if (key === EntitlementKeys.STORAGE_MAX_GB) {
        currentUsage = await this.getUsage(
          subscription.id,
          'storage.gb',
        );
      } else if (key === EntitlementKeys.SATELLITE_PROCESSING_QUOTA) {
        currentUsage = await this.getUsage(
          subscription.id,
          'satellite.processing',
        );
      } else if (key === EntitlementKeys.FINANCE_ACCOUNTS_MAX_COUNT) {
        currentUsage = await this.getUsage(
          subscription.id,
          'finance.accounts.count',
        );
      } else if (key === EntitlementKeys.AI_CREDITS) {
        currentUsage = await this.getUsage(
          subscription.id,
          'ai.credits',
        );
      }

      checks.push({
        key,
        allowed: isActive &&
          (limit === null || currentUsage < limit),
        currentUsage,
        limit,
        reason: isActive
          ? limit !== null && currentUsage >= limit
            ? 'Quota exceeded'
            : 'Entitlement enabled'
          : 'Subscription not active',
      });
    }

    const allAllowed = checks.every((c) => c.allowed);

    return {
      userId: organizationId ? undefined : userId,
      organizationId,
      plan,
      status,
      entitlements: checks,
      allAllowed,
    };
  }

  async checkEntitlement(
    userId: string,
    key: EntitlementKey,
    organizationId?: string,
  ): Promise<EntitlementCheck> {
    const resolution = await this.checkEntitlements(userId, organizationId);
    const check = resolution.entitlements.find((c) => c.key === key);

    if (!check) {
      return {
        key,
        allowed: false,
        limit: DEFAULT_LIMITS[key].limit,
        reason: 'Entitlement not available on current plan',
      };
    }

    return check;
  }

  async checkQuota(
    userId: string,
    metric: string,
    quantity: number = 1,
    organizationId?: string,
  ): Promise<{ allowed: boolean; currentUsage: number; limit: number | null }> {
    const subscription = await this.resolveSubscription(userId, organizationId);

    if (!subscription) {
      return { allowed: false, currentUsage: 0, limit: null };
    }

    const currentUsage = await this.getUsage(subscription.id, metric);
    const limit = await this.getLimit(subscription.id, metric);

    return {
      allowed: limit === null || currentUsage + quantity <= limit,
      currentUsage,
      limit,
    };
  }

  async reserveUsage(
    userId: string,
    metric: string,
    quantity: number,
    ttlSeconds: number = 300,
    organizationId?: string,
  ): Promise<UsageReservation & { reservedId: string }> {
    const subscription = await this.resolveSubscription(userId, organizationId);

    if (!subscription) {
      throw new NotFoundException('No active subscription found.');
    }

    const limit = await this.getLimit(subscription.id, metric);
    if (limit !== null && quantity > limit) {
      throw new BadRequestException(
        `Requested quantity ${quantity} exceeds quota limit ${limit}.`,
      );
    }

    const reservedAt = new Date();
    const expiresAt = new Date(reservedAt.getTime() + ttlSeconds * 1000);

    // Atomic conditional increment: only succeed if current value + quantity <= limit (or unlimited)
    const now = new Date();
    const periodStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const periodEnd = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );

    const updated = await this.prisma.usageCounter.updateMany({
      where: {
        subscriptionId: subscription.id,
        metric,
        periodStart,
        periodEnd,
        ...(limit !== null ? { value: { lte: limit - quantity } } : {}),
      },
      data: {
        value: { increment: quantity },
      },
    });

    if (updated.count === 0) {
      // Check if counter exists but is over limit, or doesn't exist yet
      const existing = await this.prisma.usageCounter.findFirst({
        where: {
          subscriptionId: subscription.id,
          metric,
          periodStart,
          periodEnd,
        },
      });

      if (!existing) {
        // Counter doesn't exist, create it with the quantity
        await this.prisma.usageCounter.create({
          data: {
            subscriptionId: subscription.id,
            metric,
            value: quantity,
            periodStart,
            periodEnd,
          },
        });
      } else {
        throw new BadRequestException(
          'Quota limit would be exceeded by this reservation.',
        );
      }
    }

    return {
      reservedId: `${subscription.id}:${metric}:${periodStart.getTime()}`,
      subscriptionId: subscription.id,
      metric,
      quantity,
      reservedAt,
      expiresAt,
    };
  }

  async commitReservation(
    userId: string,
    metric: string,
    quantity: number,
    organizationId?: string,
  ): Promise<void> {
    const subscription = await this.resolveSubscription(userId, organizationId);

    if (!subscription) {
      throw new NotFoundException('No active subscription found.');
    }

    const now = new Date();
    const periodStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const periodEnd = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );

    // Atomic conditional decrement: only commit if value >= quantity
    const updated = await this.prisma.usageCounter.updateMany({
      where: {
        subscriptionId: subscription.id,
        metric,
        periodStart,
        periodEnd,
        value: { gte: quantity },
      },
      data: {
        value: { decrement: quantity },
      },
    });

    if (updated.count === 0) {
      throw new BadRequestException(
        'Cannot commit reservation: insufficient reserved quota.',
      );
    }
  }

  async releaseReservation(
    userId: string,
    metric: string,
    quantity: number,
    organizationId?: string,
  ): Promise<void> {
    const subscription = await this.resolveSubscription(userId, organizationId);

    if (!subscription) {
      throw new NotFoundException('No active subscription found.');
    }

    const now = new Date();
    const periodStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const periodEnd = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );

    // Atomic conditional increment release: only release if value > 0
    const updated = await this.prisma.usageCounter.updateMany({
      where: {
        subscriptionId: subscription.id,
        metric,
        periodStart,
        periodEnd,
        value: { gt: 0 },
      },
      data: {
        value: { decrement: quantity },
      },
    });

    if (updated.count === 0) {
      throw new BadRequestException(
        'Cannot release reservation: no reserved quota to release.',
      );
    }
  }

  /**
   * Resolves the data access mode for a user/org based on subscription status.
   * When a paid subscription expires, is cancelled, suspended, or falls into
   * past-due, access becomes READ_ONLY rather than deleting data — customers
   * keep read access to their existing records but cannot create/modify.
   */
  async resolveAccessMode(
    userId: string,
    organizationId?: string,
  ): Promise<'FULL' | 'READ_ONLY'> {
    const subscription = await this.resolveSubscription(userId, organizationId);
    if (!subscription) {
      // No subscription = free tier with full access to free features.
      return 'FULL';
    }

    const now = Date.now();
    const status = subscription.status as string;
    const periodEnd = subscription.currentPeriodEnd
      ? new Date(subscription.currentPeriodEnd).getTime()
      : Number.POSITIVE_INFINITY;
    const trialEnd = subscription.trialEnd
      ? new Date(subscription.trialEnd).getTime()
      : Number.POSITIVE_INFINITY;

    switch (status) {
      case 'ACTIVE':
        return periodEnd > now ? 'FULL' : 'READ_ONLY';
      case 'TRIAL':
        return trialEnd > now ? 'FULL' : 'READ_ONLY';
      case 'PAST_DUE':
      case 'SUSPENDED':
      case 'EXPIRED':
      case 'CANCELLED':
        return 'READ_ONLY';
      default:
        return 'READ_ONLY';
    }
  }

  /**
   * Guards write operations. Throws when the caller only has read-only access
   * (e.g. expired subscription) so integrations fail closed instead of silently
   * mutating or destroying customer data.
   */
  async assertWriteAllowed(userId: string, organizationId?: string): Promise<void> {
    const mode = await this.resolveAccessMode(userId, organizationId);
    if (mode !== 'FULL') {
      throw new ForbiddenException(
        'Your subscription is not active. Access is read-only until you renew or reactivate. Existing data is preserved.',
      );
    }
  }

  async resetRecurringQuota(
    subscriptionId: string,
    userId: string,
    organizationId?: string,
  ): Promise<void> {
    const subscription = await this.prisma.subscription.findFirst({
      where: {
        id: subscriptionId,
        ...(organizationId ? { organizationId } : { userId }),
      },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found.');
    }

    const now = new Date();
    await this.prisma.usageCounter.updateMany({
      where: {
        subscriptionId,
        periodEnd: { lt: now },
      },
      data: {
        value: 0,
        periodStart: now,
        periodEnd: new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() + 1,
        ),
      },
    });
  }

  async cleanupExpiredReservations(): Promise<{ count: number }> {
    const now = new Date();
    const result = await this.prisma.usageCounter.deleteMany({
      where: {
        periodEnd: { lt: now },
        value: 0,
      },
    });
    return { count: result.count };
  }

  private async getUsage(
    subscriptionId: string,
    metric: string,
  ): Promise<number> {
    const now = new Date();
    const counter = await this.prisma.usageCounter.findFirst({
      where: {
        subscriptionId,
        metric,
        periodStart: { lte: now },
        periodEnd: { gt: now },
      },
    });

    return counter?.value ?? 0;
  }

  private async getLimit(
    subscriptionId: string,
    metric: string,
  ): Promise<number | null> {
    const subscription = await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
      include: { items: true },
    });

    if (!subscription) {
      return null;
    }

    const plan = subscription.plan as BillingPlan;
    const planLimits = PLAN_LIMITS[plan] ?? {};

    const metricToKey: Record<string, EntitlementKey> = {
      'farms.count': EntitlementKeys.FARMS_MAX_COUNT,
      'fields.count': EntitlementKeys.FIELDS_MAX_COUNT,
      'storage.gb': EntitlementKeys.STORAGE_MAX_GB,
      'satellite.processing': EntitlementKeys.SATELLITE_PROCESSING_QUOTA,
      'finance.accounts.count': EntitlementKeys.FINANCE_ACCOUNTS_MAX_COUNT,
      'ai.credits': EntitlementKeys.AI_CREDITS,
    };

    const key = metricToKey[metric];
    if (!key) {
      return null;
    }

    const baseLimit =
      planLimits[key] ?? DEFAULT_LIMITS[key].limit ?? null;
    if (baseLimit === null) {
      // Unlimited plan limit: add-ons cannot extend an unlimited ceiling.
      return null;
    }
    const bonus = await this.getAddOnBonus(subscriptionId, metric);
    return baseLimit + bonus;
  }

  /**
   * Sums the active add-on quota bonuses for a metric. Recalculated on every
   * check, so purchasing cancels/expiring an add-on automatically reduces the
   * entitlement ceiling without deleting customer data.
   */
  private async getAddOnBonus(
    subscriptionId: string,
    metric: string,
  ): Promise<number> {
    const subscriptionAddOn = this.prisma.subscriptionAddOn;
    if (!subscriptionAddOn?.findMany) return 0;
    const addOns = (await subscriptionAddOn.findMany({
      where: { subscriptionId, status: 'ACTIVE' },
    })) as Array<Record<string, unknown>> | undefined;
    if (!addOns?.length) return 0;
    const addOnIds = addOns.map((a) => String(a.addOnId));
    const addOnModel = this.prisma.addOn;
    const addOnRecords = addOnModel?.findMany
      ? ((await addOnModel.findMany({
          where: { id: { in: addOnIds }, isActive: true },
        })) as Array<Record<string, unknown>>)
      : [];
    let bonus = 0;
    for (const addOn of addOnRecords) {
      const b = ADDON_QUOTA_BONUS[String(addOn.key)];
      if (b && b.metric === metric) {
        bonus += b.bonus;
      }
    }
    return bonus;
  }

  /** Phase D §5: the currently active add-on entitlements for a subscription. */
  async getActiveAddOnEntitlements(subscriptionId: string) {
    const subscriptionAddOn = this.prisma.subscriptionAddOn;
    if (!subscriptionAddOn?.findMany) return [];
    const addOns = (await subscriptionAddOn.findMany({
      where: { subscriptionId, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    })) as Array<Record<string, unknown>>;
    const addOnIds = addOns.map((a) => String(a.addOnId));
    const addOnModel = this.prisma.addOn;
    const records = addOnIds.length && addOnModel?.findMany
      ? (await addOnModel.findMany({
          where: { id: { in: addOnIds }, isActive: true },
        }))
      : [];
    const byId = new Map<string, Record<string, unknown>>(
      (records as Array<Record<string, unknown>>).map((r) => [
        String(r.id),
        r,
      ]),
    );
    return addOns.map((a) => {
      const rec = byId.get(String(a.addOnId));
      return {
        subscriptionAddOnId: String(a.id),
        addOnKey: rec?.key ?? String(a.addOnId),
        addOnName: rec?.name ?? String(a.addOnId),
        quantity: Number(a.quantity),
        amountMinor: Number(a.amountMinor),
        currency: String(a.currency),
      };
    });
  }

  private emptyResolution(
    userId: string,
    organizationId: string | undefined,
    plan: BillingPlan,
  ): EntitlementResolution {
    const entitlementKeys = PLAN_ENTITLEMENTS[plan] ?? [];
    const checks: EntitlementCheck[] = entitlementKeys.map((key) => ({
      key,
      allowed: false,
      limit: DEFAULT_LIMITS[key].limit,
      reason: 'No active subscription',
    }));

    return {
      userId: organizationId ? undefined : userId,
      organizationId,
      plan,
      status: 'INACTIVE',
      entitlements: checks,
      allAllowed: false,
    };
  }
}
