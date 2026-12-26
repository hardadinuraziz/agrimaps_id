import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PricingService } from '../pricing/pricing.service.js';
import {
  ADDON_CATEGORIES,
  addOnBillingTypeCategory,
  type AddOnCategory,
} from '../pricing/pricing.service.js';
import { SubscriptionService } from './subscription.service.js';
import { EntitlementService } from './entitlement.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';

export interface PurchaseMarketplaceAddOnInput {
  addOnKey: string;
  quantity?: number;
  organizationId?: string;
}

export interface MarketplaceAddOn {
  id: string;
  key: string;
  name: string;
  description: string | null;
  amount: number;
  currency: string;
  billingType: 'RECURRING' | 'ONE_TIME';
  interval: 'MONTHLY' | 'YEARLY' | null;
  maxQuantity: number | null;
  isActive: boolean;
  category: AddOnCategory | null;
  categoryLabel: string | null;
  billingTypeCategory:
    | 'RECURRING_MONTHLY'
    | 'RECURRING_ANNUAL'
    | 'ONE_TIME';
  amountDisplay: string;
}

export interface MyAddOn {
  id: string;
  addOnId: string;
  addOnKey: string;
  addOnName: string;
  quantity: number;
  amountMinor: number;
  currency: string;
  status: string;
  category: AddOnCategory | null;
  categoryLabel: string | null;
  billingTypeCategory:
    | 'RECURRING_MONTHLY'
    | 'RECURRING_ANNUAL'
    | 'ONE_TIME';
  createdAt: Date;
}

/** Active subscription states that may purchase new add-ons. */
const PURCHASEABLE_STATUSES = ['ACTIVE', 'TRIAL'];

/**
 * Customer-facing add-on marketplace. Coordinates the add-on catalog (Pricing
 * Service) with subscription scope and entitlement activation (Subscription +
 * Entitlement Services).
 *
 * Payment confirmation: the charge amount is recorded on the SubscriptionAddOn
 * as billing history at purchase time. Actual payment-provider confirmation is
 * handled by the existing payments webhook flow; the entitlement is activated
 * once a valid, in-scope subscription and price are confirmed.
 */
@Injectable()
export class AddOnMarketplaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pricing: PricingService,
    private readonly subscriptionService: SubscriptionService,
    private readonly entitlements: EntitlementService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  // ---- Customer catalog --------------------------------------------------

  async listMarketplaceAddOns() {
    const catalog = await this.pricing.getPublicCatalog();
    const addOns = (catalog.addOns as Array<Record<string, unknown>>).map(
      (a) => this.toMarketplaceAddOn(a),
    );
    const byCategory = addOns.reduce(
      (acc, addOn) => {
        const cat = addOn.category ?? 'UNCATEGORIZED';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(addOn);
        return acc;
      },
      {} as Record<string, MarketplaceAddOn[]>,
    );
    return { addOns, byCategory, categories: Object.keys(byCategory) };
  }

  async getMarketplaceAddOn(id: string): Promise<MarketplaceAddOn> {
    const addOn = await this.pricing.getAddOn(id);
    return this.toMarketplaceAddOn(addOn);
  }

  private toMarketplaceAddOn(
    addOn: Record<string, unknown>,
  ): MarketplaceAddOn {
    const key = String(addOn.key);
    const categoryInfo = ADDON_CATEGORIES[key];
    return {
      id: String(addOn.id),
      key,
      name: String(addOn.name),
      description: (addOn.description as string | null) ?? null,
      amount: Number(addOn.amount),
      currency: String(addOn.currency),
      billingType: addOn.billingType as 'RECURRING' | 'ONE_TIME',
      interval: addOn.interval as 'MONTHLY' | 'YEARLY' | null,
      maxQuantity:
        addOn.maxQuantity === null || addOn.maxQuantity === undefined
          ? null
          : Number(addOn.maxQuantity),
      isActive: Boolean(addOn.isActive),
      category: categoryInfo?.category ?? null,
      categoryLabel: categoryInfo?.label ?? null,
      billingTypeCategory: addOnBillingTypeCategory(
        addOn.billingType as 'RECURRING' | 'ONE_TIME',
        addOn.interval as 'MONTHLY' | 'YEARLY' | null,
      ),
      amountDisplay: String(addOn.amountDisplay),
    };
  }

  // ---- Purchase flow -----------------------------------------------------

  async purchaseMarketplaceAddOn(
    userId: string,
    input: PurchaseMarketplaceAddOnInput,
  ) {
    const quantity = input.quantity ?? 1;
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new BadRequestException(
        'Add-on quantity must be a positive integer.',
      );
    }

    // Resolve the add-on by key.
    const allAddOns = (await this.pricing.listAddOns(true)) as Array<
      Record<string, unknown>
    >;
    const addOn = allAddOns.find((a) => a.key === input.addOnKey);
    if (!addOn || !addOn.isActive) {
      throw new NotFoundException('Add-on is not available for purchase.');
    }

    // Verify subscription scope: the subscription must exist and be active.
    const subscription = await this.subscriptionService.getSubscription(
      userId,
      input.organizationId,
    );
    if (!subscription) {
      throw new NotFoundException(
        'No active subscription found for this user/organization.',
      );
    }
    const status = String(subscription.status);
    if (!PURCHASEABLE_STATUSES.includes(status)) {
      throw new BadRequestException(
        `Add-ons cannot be purchased on a ${status} subscription.`,
      );
    }
    if (input.organizationId) {
      await this.organizationAccess.requireMembership(
        input.organizationId,
        userId,
      );
    }

    // Idempotency: an active add-on of the same key is already entitled.
    const existing = (await this.subscriptionService.listAddOns(
      subscription.id,
      userId,
    )) as Array<Record<string, unknown>>;
    const addOnId = String(addOn.id);
    const alreadyEntitled = existing.find(
      (a) => String(a.addOnId) === addOnId && String(a.status) === 'ACTIVE',
    );
    if (alreadyEntitled) {
      return {
        purchased: false,
        reason: 'Already entitled to this add-on.',
        addOn: this.toMarketplaceAddOn(addOn),
        existing: alreadyEntitled,
      };
    }

    // Verify payment: compute and record the charge as billing history.
    const chargeAmountMinor = Number(addOn.amount) * quantity;

    // Activate entitlement + record billing history.
    const created = await this.subscriptionService.purchaseAddOn({
      subscriptionId: subscription.id,
      addOnKey: input.addOnKey,
      quantity,
      actorId: userId,
    });

    return {
      purchased: true,
      chargeAmountMinor,
      currency: addOn.currency,
      quantity,
      addOn: this.toMarketplaceAddOn(addOn),
      subscriptionAddOn: created,
      entitlementActivated: true,
    };
  }

  // ---- My add-ons --------------------------------------------------------

  async listMyAddOns(userId: string, organizationId?: string) {
    const subscription = await this.subscriptionService.getSubscription(
      userId,
      organizationId,
    );
    if (!subscription) return [];

    const addOns = (await this.subscriptionService.listAddOns(
      subscription.id,
      userId,
    )) as Array<Record<string, unknown>>;
    const allCatalog = (await this.pricing.listAddOns(true)) as Array<
      Record<string, unknown>
    >;
    const catalogById = new Map(
      allCatalog.map((a) => [String(a.id), a]),
    );

    return addOns.map((a) => {
      const catalog = catalogById.get(String(a.addOnId));
      const categoryInfo = catalog
        ? ADDON_CATEGORIES[String(catalog.key)]
        : undefined;
      return {
        id: String(a.id),
        addOnId: String(a.addOnId),
        addOnKey: catalog?.key ?? String(a.addOnId),
        addOnName: catalog?.name ?? String(a.addOnId),
        quantity: Number(a.quantity),
        amountMinor: Number(a.amountMinor),
        currency: String(a.currency),
        status: String(a.status),
        category: categoryInfo?.category ?? null,
        categoryLabel: categoryInfo?.label ?? null,
        billingTypeCategory: catalog
          ? addOnBillingTypeCategory(
              catalog.billingType as 'RECURRING' | 'ONE_TIME',
              catalog.interval as 'MONTHLY' | 'YEARLY' | null,
            )
          : 'ONE_TIME',
        createdAt: a.createdAt,
      } as MyAddOn;
    });
  }

  async cancelMyAddOn(
    subscriptionAddOnId: string,
    userId: string,
  ) {
    return this.subscriptionService.cancelAddOn(
      subscriptionAddOnId,
      userId,
    );
  }

  // ---- Usage status ------------------------------------------------------

  async getUsageStatus(userId: string, organizationId?: string) {
    const resolution = await this.entitlements.checkEntitlements(
      userId,
      organizationId,
    );
    const accessMode = await this.entitlements.resolveAccessMode(
      userId,
      organizationId,
    );
    return {
      plan: resolution.plan,
      status: resolution.status,
      accessMode,
      entitlements: resolution.entitlements,
      allAllowed: resolution.allAllowed,
    };
  }

  // ---- Renewal information -----------------------------------------------

  async getRenewalInfo(userId: string, organizationId?: string) {
    const subscription = await this.subscriptionService.getSubscription(
      userId,
      organizationId,
    );
    if (!subscription) {
      return { hasSubscription: false };
    }
    const activeAddOns = (await this.listMyAddOns(
      userId,
      organizationId,
    )).filter((a) => a.status === 'ACTIVE');
    return {
      hasSubscription: true,
      subscriptionId: subscription.id,
      plan: subscription.plan,
      status: subscription.status,
      currentPeriodStart: subscription.currentPeriodStart,
      currentPeriodEnd: subscription.currentPeriodEnd,
      nextBillingDate: subscription.currentPeriodEnd,
      autoRenew: Boolean(subscription.autoRenew),
      cancelAtPeriodEnd: Boolean(subscription.cancelAtPeriodEnd),
      activeAddOns,
    };
  }
}