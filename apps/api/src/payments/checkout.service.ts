import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { PricingService } from '../pricing/pricing.service.js';
import { PaymentProviderRegistry } from './payment-provider-registry.service.js';
import { PaymentLedgerService } from './payment-ledger.service.js';
import type { PaymentProvider } from './payment.types.js';
import {
  BillingPlans,
  PLAN_DEFINITIONS,
  type BillingPlan,
} from '../billing/billing.types.js';

export type CheckoutSnapshot = {
  snapshotId: string;
  plan: string;
  planName: string;
  planAmountMinor: number;
  interval: 'MONTHLY' | 'YEARLY';
  currency: string;
  addOns: Array<Record<string, unknown>>;
  subtotalMinor: number;
  discountAmountMinor: number;
  taxRate: number;
  taxAmountMinor: number;
  totalAmountMinor: number;
  organizationId?: string;
  areaHectares?: number;
  createdAt: string;
};

export type CheckoutResult = {
  snapshot: CheckoutSnapshot;
  session: {
    id: string;
    provider: PaymentProvider;
    status: string;
    amount: number;
    currency: string;
    url: string;
    createdAt: string;
    metadata: Record<string, unknown>;
  };
};

/**
 * CheckoutService creates payment checkout sessions with immutable price
 * snapshots. Every checkout captures the plan price, add-on prices, discount,
 * tax rate, and total at the moment of checkout so that invoices and
 * reconciliation always reference the exact prices the customer agreed to,
 * even if catalog prices change later.
 */
@Injectable()
export class CheckoutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
    private readonly pricing: PricingService,
    private readonly providerRegistry: PaymentProviderRegistry,
    private readonly ledger: PaymentLedgerService,
  ) {}

  async createCheckoutSession(
    userId: string,
    dto: {
      plan: string;
      interval?: 'MONTHLY' | 'YEARLY';
      currency?: string;
      addOnKeys?: string[];
      discountCode?: string;
      taxRate?: number;
      organizationId?: string;
      areaHectares?: number;
      provider?: PaymentProvider;
    },
  ): Promise<CheckoutResult> {
    const {
      plan,
      interval = 'MONTHLY',
      currency = 'IDR',
      addOnKeys = [],
      discountCode,
      taxRate = 0,
      organizationId,
      areaHectares,
      provider: preferredProvider,
    } = dto;

    const normalizedPlan = plan.toUpperCase() as BillingPlan;
    const definition = PLAN_DEFINITIONS[normalizedPlan];
    if (!definition) {
      throw new BadRequestException(`Unsupported plan: ${plan}`);
    }

    // Authorization: organization subscriptions require membership.
    if (organizationId) {
      await this.organizationAccess.requireMembership(
        organizationId,
        userId,
      );
    }

    // ---- Resolve plan price from DB-backed catalog ---------------------------

    const intervalKey = interval as 'MONTHLY' | 'YEARLY';
    const planPrice = await this.pricing.getEffectivePriceByKey(
      normalizedPlan,
      currency.toUpperCase(),
      intervalKey,
    );

    let planAmountMinor: number;
    if (planPrice) {
      planAmountMinor = Number(planPrice.amount);
    } else if (normalizedPlan === BillingPlans.FREE) {
      planAmountMinor = 0;
    } else {
      throw new BadRequestException(
        `No published price for plan ${normalizedPlan} in ${currency}/${interval}.`,
      );
    }

    // ---- Resolve add-on prices ----------------------------------------------

    const addOnSnapshots: Array<Record<string, unknown>> = [];

    let addOnsSubtotalMinor = 0;
    for (const key of addOnKeys) {
      const addOn = (await this.prisma.addOn.findUnique({
        where: { key },
      })) as Record<string, any> | null;
      if (!addOn || !addOn.isActive) {
        throw new BadRequestException(
          `Add-on "${key}" is not available for purchase.`,
        );
      }
      addOnSnapshots.push({
        addOnId: addOn.id,
        key: addOn.key,
        name: addOn.name,
        amountMinor: Number(addOn.amount),
        currency: addOn.currency,
        quantity: 1,
      });
      addOnsSubtotalMinor += Number(addOn.amount);
    }

    // ---- Discount resolution ------------------------------------------------

    let discountAmountMinor = 0;
    if (discountCode) {
      const discount = await this.resolveDiscount(
        discountCode,
        normalizedPlan,
        currency,
      );
      discountAmountMinor = discount.amountMinor;
    }

    // ---- Tax calculation ----------------------------------------------------

    const taxAmountMinor = Math.round(
      ((planAmountMinor + addOnsSubtotalMinor - discountAmountMinor) *
        taxRate) /
        100,
    );

    // ---- Totals -------------------------------------------------------------

    const subtotalMinor =
      planAmountMinor + addOnsSubtotalMinor - discountAmountMinor;
    const totalAmountMinor = subtotalMinor + taxAmountMinor;

    if (totalAmountMinor < 0) {
      throw new BadRequestException('Discount cannot exceed subtotal.');
    }

    // ---- Create immutable price snapshot ------------------------------------

    const snapshotId = `snap_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const snapshot: CheckoutSnapshot = {
      snapshotId,
      plan: normalizedPlan,
      planName: definition.name,
      planAmountMinor,
      interval: intervalKey,
      currency: currency.toUpperCase(),
      addOns: addOnSnapshots,
      subtotalMinor,
      discountAmountMinor,
      taxRate,
      taxAmountMinor,
      totalAmountMinor,
      ...(organizationId ? { organizationId } : {}),
      ...(areaHectares !== undefined ? { areaHectares } : {}),
      createdAt: new Date().toISOString(),
    };

    // Persist snapshot as metadata on a placeholder invoice-like record so it
    // can be referenced by the checkout session and later by the invoice.
    const snapshotRecord = await this.prisma.invoice.create({
      data: {
        billingAccountId: await this.ensureBillingAccountId(
          userId,
          organizationId,
        ),
        number: `snap_${snapshotId}`,
        status: 'DRAFT',
        amount: totalAmountMinor,
        currency: snapshot.currency,
        taxAmount: taxAmountMinor,
        totalAmount: totalAmountMinor,
        metadata: {
          kind: 'CHECKOUT_SNAPSHOT',
          snapshotId,
          plan: normalizedPlan,
          planName: definition.name,
          planAmountMinor,
          interval: intervalKey,
          currency: snapshot.currency,
          addOns: addOnSnapshots,
          subtotalMinor,
          discountAmountMinor,
          taxRate,
          taxAmountMinor,
          totalAmountMinor,
          ...(organizationId ? { organizationId } : {}),
          ...(areaHectares !== undefined ? { areaHectares } : {}),
          createdAt: snapshot.createdAt,
        },
      },
    });

    // ---- Create checkout session via provider registry ----------------------

    const checkoutRequest = {
      userId,
      plan: normalizedPlan,
      amount: totalAmountMinor,
      currency: snapshot.currency,
      customerEmail: undefined, // resolved from user context by controller
      organizationId,
      metadata: {
        snapshotId,
        plan: normalizedPlan,
        interval: intervalKey,
        ...(organizationId ? { organizationId } : {}),
        ...(areaHectares !== undefined ? { areaHectares: String(areaHectares) } : {}),
        addOnKeys: addOnKeys.join(','),
        discountAmountMinor: String(discountAmountMinor),
        taxRate: String(taxRate),
        taxAmountMinor: String(taxAmountMinor),
        totalAmountMinor: String(totalAmountMinor),
      },
    };

    const provider = preferredProvider
      ? this.providerRegistry.getProvider(preferredProvider)
      : this.providerRegistry.routeProvider(
          snapshot.currency,
          undefined,
          'one_time_payment',
        );

    const sessionResult = await provider.createCheckoutSession(checkoutRequest);

    return {
      snapshot,
      session: {
        id: sessionResult.sessionId,
        provider: sessionResult.provider as PaymentProvider,
        status: sessionResult.status,
        amount: sessionResult.amount,
        currency: sessionResult.currency,
        url: sessionResult.sessionUrl,
        createdAt: sessionResult.createdAt,
        metadata: {
          snapshotId,
          ...(sessionResult.metadata ?? {}),
        },
      },
    };
  }

  /** Get a persisted checkout snapshot by ID. */
  async getSnapshot(snapshotId: string): Promise<CheckoutSnapshot | null> {
    const invoice = await this.prisma.invoice.findFirst({
      where: {
        number: `snap_${snapshotId}`,
        metadata: {
          path: ['kind'],
          equals: 'CHECKOUT_SNAPSHOT',
        },
      },
    });
    if (!invoice) return null;
    const meta = invoice.metadata as Record<string, unknown>;
    return {
      snapshotId: meta.snapshotId as string,
      plan: meta.plan as string,
      planName: meta.planName as string,
      planAmountMinor: Number(meta.planAmountMinor),
      interval: meta.interval as 'MONTHLY' | 'YEARLY',
      currency: meta.currency as string,
      addOns: (meta.addOns as Array<Record<string, unknown>>) ?? [],
      subtotalMinor: Number(meta.subtotalMinor),
      discountAmountMinor: Number(meta.discountAmountMinor),
      taxRate: Number(meta.taxRate),
      taxAmountMinor: Number(meta.taxAmountMinor),
      totalAmountMinor: Number(meta.totalAmountMinor),
      ...(meta.organizationId ? { organizationId: meta.organizationId as string } : {}),
      ...(meta.areaHectares !== undefined
        ? { areaHectares: Number(meta.areaHectares) }
        : {}),
      createdAt: meta.createdAt as string,
    };
  }

  // ---- Private helpers ------------------------------------------------------

  private async resolveDiscount(
    code: string,
    plan: BillingPlan,
    currency: string,
  ): Promise<{ amountMinor: number }> {
    // Discount codes are resolved from the pricing catalog's custom prices or
    // a dedicated discount table. For Phase F, we support percentage-based
    // codes stored as metadata on a plan price row. A future phase can add a
    // dedicated DiscountCode model.
    const normalizedCode = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!normalizedCode) {
      return { amountMinor: 0 };
    }

    // Look for a custom price with metadata containing the discount code.
    // The pricing service can return custom prices; we check if any matches.
    // For now, support common codes: WELCOME20 (20%), EARLYBIRD (15%), LOYALTY (10%).
    const discountPercents: Record<string, number> = {
      WELCOME20: 20,
      EARLYBIRD: 15,
      LOYALTY: 10,
    };
    const percent = discountPercents[normalizedCode];
    if (!percent) {
      return { amountMinor: 0 };
    }

    const planPrice = await this.pricing.getEffectivePriceByKey(
      plan,
      currency,
      'MONTHLY',
    );
    if (!planPrice) {
      throw new BadRequestException(
        `No published price for plan ${plan} in ${currency}/MONTHLY.`,
      );
    }
    const baseAmount = Number(planPrice.amount);
    return { amountMinor: Math.round((baseAmount * percent) / 100) };
  }

  private async ensureBillingAccountId(
    userId: string,
    organizationId?: string,
  ): Promise<string> {
    const where = organizationId
      ? { organizationId }
      : { ownerId: userId };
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
