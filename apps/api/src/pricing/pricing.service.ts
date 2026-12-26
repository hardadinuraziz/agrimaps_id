import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PriceApprovalService, PriceApprovalStatus } from './price-approval.service.js';

export interface PlanInput {
  key: string;
  name: string;
  description?: string;
  billingUnit: 'per_user' | 'per_organization';
  isActive?: boolean;
}

export interface PriceInput {
  planId: string;
  currency: string;
  interval: 'MONTHLY' | 'YEARLY';
  amountMinor: number;
  priceType?: 'STANDARD' | 'CUSTOM' | 'ENTERPRISE_CONTRACT';
  status?: PriceApprovalStatus;
  effectiveDate?: string;
  expirationDate?: string;
  organizationId?: string;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface FeatureInput {
  key: string;
  name: string;
  description?: string;
  category: 'GIS' | 'AGRICULTURE' | 'AI' | 'FINANCE' | 'ENTERPRISE';
  isAvailable?: boolean;
  meteringType?: 'NONE' | 'METERED' | 'QUOTA';
  defaultLimits?: Record<string, unknown>;
  standaloneAmountMinor?: number | null;
  standaloneCurrency?: string | null;
  standaloneInterval?: 'MONTHLY' | 'YEARLY' | null;
  requiredDependencies?: string[];
  billingType?: 'INCLUDED_IN_PLAN' | 'PAID_ADDON' | 'USAGE_BASED' | 'ONE_TIME_SERVICE' | 'ENTERPRISE_CUSTOM';
  publicationStatus?: 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'DEPRECATED';
}

export interface FeatureDependencyInput {
  dependsOnId: string;
  required?: boolean;
}

export interface AddOnInput {
  key: string;
  name: string;
  description?: string;
  amountMinor: number;
  currency?: string;
  billingType: 'RECURRING' | 'ONE_TIME';
  interval?: 'MONTHLY' | 'YEARLY';
  maxQuantity?: number;
  isActive?: boolean;
}

export type AddOnCategory =
  | 'GIS'
  | 'AI'
  | 'FINANCE'
  | 'CAPACITY'
  | 'SERVICES';

export interface AddOnCategoryInfo {
  category: AddOnCategory;
  label: string;
}

/** Phase D §1: add-on categories. Stored per-key (the AddOn model has no
 *  category column and migrations are out of scope), so category is derived
 *  from the add-on key for marketplace grouping and filtering. */
export const ADDON_CATEGORIES: Record<string, AddOnCategoryInfo> = {
  // GIS
  advanced_gis: { category: 'GIS', label: 'Advanced GIS' },
  satellite_imagery: { category: 'GIS', label: 'Satellite Imagery' },
  ndvi_analysis: { category: 'GIS', label: 'NDVI Analysis' },
  // AI
  ai_credits: { category: 'AI', label: 'Additional AI Credits' },
  crop_prediction: { category: 'AI', label: 'Crop Prediction' },
  advanced_ai_analytics: { category: 'AI', label: 'Advanced AI Analytics' },
  // FINANCE
  advanced_finance: { category: 'FINANCE', label: 'Advanced Finance' },
  bank_connection_capacity: { category: 'FINANCE', label: 'Bank Connection Capacity' },
  automatic_reconciliation: { category: 'FINANCE', label: 'Automatic Reconciliation' },
  multi_currency: { category: 'FINANCE', label: 'Multi-Currency' },
  finance_ai: { category: 'FINANCE', label: 'Finance AI' },
  // CAPACITY
  additional_farms: { category: 'CAPACITY', label: 'Additional Farms' },
  additional_fields: { category: 'CAPACITY', label: 'Additional Fields' },
  additional_users: { category: 'CAPACITY', label: 'Additional Users' },
  additional_storage: { category: 'CAPACITY', label: 'Additional Storage' },
  // SERVICES
  professional_mapping: { category: 'SERVICES', label: 'Professional Mapping' },
  gis_data_processing: { category: 'SERVICES', label: 'GIS Data Processing' },
  enterprise_implementation: { category: 'SERVICES', label: 'Enterprise Implementation' },
  custom_integration: { category: 'SERVICES', label: 'Custom Integration' },
  // Legacy seeded keys (kept for backwards compatibility)
  satellite_processing_quota: { category: 'GIS', label: 'Satellite Processing Quota' },
  additional_bank_accounts: { category: 'FINANCE', label: 'Additional Bank Accounts' },
  advanced_financial_reports: { category: 'FINANCE', label: 'Advanced Financial Reports' },
  professional_mapping_services: { category: 'SERVICES', label: 'Professional Mapping Services' },
};

/** Phase D §2: billing-type display category derived from the stored
 *  billingType + interval (AddOnBillingType is RECURRING | ONE_TIME; monthly
 *  vs annual is carried by the interval column). */
export function addOnBillingTypeCategory(
  billingType: 'RECURRING' | 'ONE_TIME',
  interval: 'MONTHLY' | 'YEARLY' | null,
): 'RECURRING_MONTHLY' | 'RECURRING_ANNUAL' | 'ONE_TIME' {
  if (billingType === 'ONE_TIME') return 'ONE_TIME';
  if (interval === 'YEARLY') return 'RECURRING_ANNUAL';
  return 'RECURRING_MONTHLY';
}

/**
 * Resource/quota limits attached to a plan (stored as JSON on Plan.limits).
 * Every value is a non-negative integer count/amount; absent means "no limit
 * configured for that resource".
 */
export interface PlanLimits {
  maxUsers?: number;
  maxFarms?: number;
  maxFields?: number;
  maxOrganizations?: number;
  storageGb?: number;
  aiCreditsMonthly?: number;
  satelliteProcessingHa?: number;
  bankAccounts?: number;
  /** Additional configurable resources keyed by name. */
  [resource: string]: number | undefined;
}

export interface AnnualPriceInput {
  planId: string;
  currency: string;
  /** Fixed / promotional annual amount in minor units. */
  amountMinor: number;
  /** Campaign validity window (optional). */
  effectiveDate?: string;
  expirationDate?: string;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  organizationId?: string;
}

export interface AnnualDiscount {
  currency: string;
  monthlyMinor: number;
  yearlyMinor: number;
  /** Equivalent of 12 monthly payments, in minor units. */
  twelveMonthMinor: number;
  /** Savings vs paying monthly for a year, in minor units. */
  savingsMinor: number;
  /** Discount percent vs 12 monthly payments, rounded to 2 decimals. */
  discountPercent: number;
}

const CURRENCY_MINOR_UNITS: Record<string, number> = { IDR: 2, USD: 2 };

/**
 * Formats a minor-unit integer as a major-unit string (presentation only,
 * never used for arithmetic). Uses integer division so no floating point
 * financial value is ever computed.
 */
export function formatMinor(amountMinor: number, currency = 'IDR'): string {
  const decimals = CURRENCY_MINOR_UNITS[currency] ?? 2;
  const factor = 10 ** decimals;
  const sign = amountMinor < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(amountMinor));
  const whole = Math.trunc(abs / factor);
  const frac = abs % factor;
  return `${sign}${whole}.${String(frac).padStart(decimals, '0')}`;
}

/**
 * PricingService is the centralized, database-backed pricing authority
 * (Phase 2). It manages plans, versioned prices (monthly/annual, multi-currency,
 * draft/published/archived, effective-dated, custom org contracts), the feature
 * catalog, and add-ons. All monetary values are integer minor units.
 */
@Injectable()
export class PricingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly approval: PriceApprovalService,
  ) {}

  // ---- Plans ---------------------------------------------------------------

  async createPlan(input: PlanInput) {
    this.assertPlanKey(input.key);
    return this.prisma.plan.create({
      data: {
        key: input.key,
        name: input.name,
        description: input.description,
        billingUnit: input.billingUnit,
        isActive: input.isActive ?? true,
      },
    });
  }

  async listPlans(includeInactive = true) {
    return this.prisma.plan.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: { key: 'asc' },
      include: { prices: true },
    });
  }

  async getPlan(id: string) {
    const plan = await this.prisma.plan.findUnique({
      where: { id },
      include: { prices: true },
    });
    if (!plan) throw new NotFoundException('Plan not found.');
    return plan;
  }

  async updatePlan(id: string, input: Partial<PlanInput>) {
    await this.getPlan(id);
    return this.prisma.plan.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.billingUnit !== undefined ? { billingUnit: input.billingUnit } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
  }

  async setPlanActive(id: string, isActive: boolean) {
    await this.getPlan(id);
    return this.prisma.plan.update({ where: { id }, data: { isActive } });
  }

  // ---- Plan features (assignment) -----------------------------------------

  /**
   * Replaces the set of feature keys granted by a plan. Every key must exist in
   * the feature catalog. Stored as a JSON array of keys on Plan.features.
   */
  async setPlanFeatures(id: string, featureKeys: string[]) {
    await this.getPlan(id);
    const keys = Array.from(new Set(featureKeys));
    await this.assertFeaturesExist(keys);
    return this.prisma.plan.update({
      where: { id },
      data: { features: keys },
    });
  }

  /** Grants a single feature to a plan (idempotent). */
  async addPlanFeature(id: string, featureKey: string) {
    await this.getPlan(id);
    await this.assertFeaturesExist([featureKey]);
    const current = await this.readPlanFeatureKeys(id);
    if (current.includes(featureKey)) {
      return this.getPlan(id);
    }
    return this.prisma.plan.update({
      where: { id },
      data: { features: [...current, featureKey] },
    });
  }

  /** Revokes a single feature from a plan (idempotent). */
  async removePlanFeature(id: string, featureKey: string) {
    await this.getPlan(id);
    const current = await this.readPlanFeatureKeys(id);
    const next = current.filter((k) => k !== featureKey);
    return this.prisma.plan.update({
      where: { id },
      data: { features: next },
    });
  }

  // ---- Plan limits (resource / AI / storage / user / farm / field) ---------

  /**
   * Replaces a plan's resource/quota limits. Numeric values must be non-negative
   * integers. Stored as JSON on Plan.limits.
   */
  async setPlanLimits(id: string, limits: PlanLimits) {
    await this.getPlan(id);
    this.validatePlanLimits(limits);
    return this.prisma.plan.update({
      where: { id },
      data: { limits: limits as object },
    });
  }

  // ---- Annual discount -----------------------------------------------------

  /**
   * Creates a YEARLY price (fixed or promotional annual amount) with an optional
   * campaign validity window, then reports the effective annual discount vs 12
   * monthly payments. Never assumes 10x monthly — the ratio is derived from the
   * stored monthly and yearly prices.
   */
  async createAnnualPrice(input: AnnualPriceInput) {
    const price = await this.createPrice({
      planId: input.planId,
      currency: input.currency,
      interval: 'YEARLY',
      amountMinor: input.amountMinor,
      status: input.status,
      effectiveDate: input.effectiveDate,
      expirationDate: input.expirationDate,
      organizationId: input.organizationId,
      priceType: input.organizationId ? 'CUSTOM' : 'STANDARD',
    });
    const discount = await this.getAnnualDiscount(
      input.planId,
      input.currency,
    );
    return { price, discount };
  }

  /**
   * Computes the annual discount from the effective published monthly and yearly
   * prices. Returns null when either price is missing.
   */
  async getAnnualDiscount(
    planId: string,
    currency: string,
  ): Promise<AnnualDiscount | null> {
    const normalized = currency.toUpperCase();
    const [monthly, yearly] = await Promise.all([
      this.getEffectivePrice(planId, normalized, 'MONTHLY'),
      this.getEffectivePrice(planId, normalized, 'YEARLY'),
    ]);
    if (!monthly || !yearly) return null;

    const monthlyMinor = Number(monthly.amount);
    const yearlyMinor = Number(yearly.amount);
    const twelveMonthMinor = monthlyMinor * 12;
    const savingsMinor = twelveMonthMinor - yearlyMinor;
    const discountPercent =
      twelveMonthMinor > 0
        ? Math.round((savingsMinor / twelveMonthMinor) * 10000) / 100
        : 0;

    return {
      currency: normalized,
      monthlyMinor,
      yearlyMinor,
      twelveMonthMinor,
      savingsMinor,
      discountPercent,
    };
  }

  // ---- Prices --------------------------------------------------------------

  async createPrice(input: PriceInput) {
    this.validateAmount(input.amountMinor);
    const plan = await this.prisma.plan.findUnique({ where: { id: input.planId } });
    if (!plan) throw new NotFoundException('Plan not found.');

    if (input.organizationId) {
      await this.assertOrganizationExists(input.organizationId);
    }
    if (
      (input.priceType === 'CUSTOM' || input.priceType === 'ENTERPRISE_CONTRACT') &&
      !input.organizationId
    ) {
      throw new BadRequestException(
        'Custom and enterprise-contract prices require an organizationId.',
      );
    }

    const version = await this.nextVersion(input);

    return this.prisma.planPrice.create({
      data: {
        planId: input.planId,
        currency: input.currency.toUpperCase(),
        interval: input.interval,
        amount: input.amountMinor,
        priceType: input.priceType ?? 'STANDARD',
        status: input.status ?? 'DRAFT',
        version,
        effectiveDate: input.effectiveDate ? new Date(input.effectiveDate) : null,
        expirationDate: input.expirationDate
          ? new Date(input.expirationDate)
          : null,
        organizationId: input.organizationId ?? null,
        createdBy: input.createdBy ?? null,
        updatedBy: input.updatedBy ?? null,
      },
    });
  }

  /**
   * Register a newly created price as DRAFT in the approval state machine.
   * Called by PlatformPricingController after creating a price.
   */
  registerDraft(
    planPriceId: string,
    actorId: string,
    version: number,
    effectiveDate: Date | null = null,
    scheduledPublishAt: Date | null = null,
  ) {
    return this.approval.initDraft(
      planPriceId,
      actorId,
      version,
      effectiveDate,
      scheduledPublishAt,
    );
  }

  async listPrices(planId: string) {
    await this.getPlan(planId);
    return this.prisma.planPrice.findMany({
      where: { planId },
      orderBy: [{ version: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async publishPrice(id: string, actorId?: string) {
    const price = (await this.prisma.planPrice.findUnique({
      where: { id },
    })) as Record<string, unknown> | null;
    if (!price) throw new NotFoundException('Price not found.');

    const approvalState = this.approval.getApprovalState(id);
    if (approvalState) {
      if (approvalState.status === 'PUBLISHED') {
        throw new BadRequestException(
          'Published prices are immutable. Create a new version instead.',
        );
      }
      if (approvalState.status !== 'APPROVED') {
        throw new BadRequestException(
          `Only APPROVED prices can be published (current: ${approvalState.status}).`,
        );
      }
    }

    // Archive any other currently-published price for the same key so the
    // effective price resolution always yields exactly one published version.
    await this.prisma.planPrice.updateMany({
      where: {
        planId: price.planId as string,
        currency: price.currency as string,
        interval: price.interval as string,
        priceType: price.priceType as string,
        organizationId: (price.organizationId as string | null) ?? null,
        status: 'PUBLISHED',
        id: { not: id },
      },
      data: { status: 'ARCHIVED' },
    });

    if (approvalState) {
      this.approval.publish(id, actorId ?? 'system');
    }

    return this.prisma.planPrice.update({
      where: { id },
      data: { status: 'PUBLISHED' },
    });
  }

  async archivePrice(id: string, actorId?: string) {
    const price = await this.prisma.planPrice.findUnique({ where: { id } });
    if (!price) throw new NotFoundException('Price not found.');

    const approvalState = this.approval.getApprovalState(id);
    if (approvalState?.status === 'ARCHIVED') {
      throw new BadRequestException('Price is already archived.');
    }

    if (approvalState) {
      this.approval.archive(id, actorId ?? 'system');
    }

    return this.prisma.planPrice.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });
  }

  /**
   * Resolves the effective STANDARD price for a plan/currency/interval as of
   * now: the highest-version PUBLISHED price whose effective window covers now.
   */
  async getEffectivePrice(
    planId: string,
    currency: string,
    interval: 'MONTHLY' | 'YEARLY',
  ) {
    return this.resolveEffective(planId, currency.toUpperCase(), interval, null, 'STANDARD');
  }

  /**
   * Resolves the effective STANDARD price by plan key (e.g. "PRO"). Used by
   * subscription flows that reference plans by their BillingPlan key.
   */
  async getEffectivePriceByKey(
    planKey: string,
    currency: string,
    interval: 'MONTHLY' | 'YEARLY',
  ) {
    const plan = (await this.prisma.plan.findUnique({
      where: { key: planKey },
    })) as { id: string } | null;
    if (!plan) return null;
    return this.getEffectivePrice(plan.id, currency.toUpperCase(), interval);
  }

  /**
   * Resolves the effective price for an organization, preferring a custom /
   * enterprise-contract price bound to that org and falling back to STANDARD.
   */
  async getEffectivePriceForOrg(
    planId: string,
    organizationId: string,
    currency: string,
    interval: 'MONTHLY' | 'YEARLY',
  ) {
    const custom = await this.resolveEffective(
      planId,
      currency.toUpperCase(),
      interval,
      organizationId,
      'CUSTOM',
    );
    if (custom) return custom;
    const contract = await this.resolveEffective(
      planId,
      currency.toUpperCase(),
      interval,
      organizationId,
      'ENTERPRISE_CONTRACT',
    );
    if (contract) return contract;
    return this.resolveEffective(
      planId,
      currency.toUpperCase(),
      interval,
      null,
      'STANDARD',
    );
  }

  private async resolveEffective(
    planId: string,
    currency: string,
    interval: 'MONTHLY' | 'YEARLY',
    organizationId: string | null,
    priceType: 'STANDARD' | 'CUSTOM' | 'ENTERPRISE_CONTRACT',
  ) {
    const candidates = (await this.prisma.planPrice.findMany({
      where: {
        planId,
        currency,
        interval,
        priceType,
        status: 'PUBLISHED',
        organizationId,
      },
    })) as Array<{
      id: string;
      version: number;
      effectiveDate: Date | string | null;
      expirationDate: Date | string | null;
      amount: number;
      currency: string;
      interval: string;
      priceType: string;
    }>;

    const now = Date.now();
    const effective = candidates
      .filter((p) => {
        const startOk = !p.effectiveDate || new Date(p.effectiveDate).getTime() <= now;
        const endOk =
          !p.expirationDate || new Date(p.expirationDate).getTime() >= now;
        return startOk && endOk;
      })
      .sort((a, b) => {
        if (b.version !== a.version) return b.version - a.version;
        const aStart = a.effectiveDate ? new Date(a.effectiveDate).getTime() : 0;
        const bStart = b.effectiveDate ? new Date(b.effectiveDate).getTime() : 0;
        return bStart - aStart;
      });

    const chosen = effective[0];
    if (!chosen) return null;
    return {
      ...chosen,
      amountDisplay: formatMinor(chosen.amount, chosen.currency),
    };
  }

  // ---- Feature catalog -----------------------------------------------------

  async createFeature(input: FeatureInput) {
    return this.prisma.featureCatalog.create({
      data: {
        key: input.key,
        name: input.name,
        description: input.description,
        category: input.category,
        isAvailable: input.isAvailable ?? true,
        meteringType: input.meteringType ?? 'NONE',
        defaultLimits: (input.defaultLimits ?? {}) as any,
        standaloneAmount: input.standaloneAmountMinor ?? null,
        standaloneCurrency: input.standaloneCurrency ?? null,
        requiredDependencies: (input.requiredDependencies ?? []) as any,
      },
    });
  }

  async listFeatures(category?: string) {
    return this.prisma.featureCatalog.findMany({
      where: category ? { category } : {},
      orderBy: [{ category: 'asc' }, { key: 'asc' }],
    });
  }

  async getFeature(id: string) {
    const feature = await this.prisma.featureCatalog.findUnique({ where: { id } });
    if (!feature) throw new NotFoundException('Feature not found.');
    return feature;
  }

  async updateFeature(id: string, input: Partial<FeatureInput>) {
    await this.getFeature(id);
    return this.prisma.featureCatalog.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.isAvailable !== undefined ? { isAvailable: input.isAvailable } : {}),
        ...(input.meteringType !== undefined ? { meteringType: input.meteringType } : {}),
        ...(input.defaultLimits !== undefined
          ? { defaultLimits: input.defaultLimits as any }
          : {}),
        ...(input.standaloneAmountMinor !== undefined
          ? { standaloneAmount: input.standaloneAmountMinor }
          : {}),
        ...(input.standaloneCurrency !== undefined
          ? { standaloneCurrency: input.standaloneCurrency }
          : {}),
        ...(input.standaloneInterval !== undefined
          ? { standaloneInterval: input.standaloneInterval }
          : {}),
        ...(input.requiredDependencies !== undefined
          ? { requiredDependencies: input.requiredDependencies as any }
          : {}),
        ...(input.billingType !== undefined
          ? { billingType: input.billingType }
          : {}),
        ...(input.publicationStatus !== undefined
          ? { publicationStatus: input.publicationStatus }
          : {}),
      },
    });
  }

  // ---- Feature lifecycle ---------------------------------------------------

  /**
   * Activates a feature: sets publicationStatus to ACTIVE and isAvailable true.
   * Validates that all required dependencies are themselves ACTIVE.
   */
  async activateFeature(id: string) {
    const feature = await this.getFeature(id);
    await this.assertDependenciesActive(feature.key, feature.requiredDependencies as string[]);
    return this.prisma.featureCatalog.update({
      where: { id },
      data: { publicationStatus: 'ACTIVE', isAvailable: true },
    });
  }

  /**
   * Deactivates a feature: sets isAvailable false but keeps publicationStatus
   * unchanged so existing subscriptions are not retroactively broken.
   */
  async deactivateFeature(id: string) {
    await this.getFeature(id);
    return this.prisma.featureCatalog.update({
      where: { id },
      data: { isAvailable: false },
    });
  }

  /**
   * Retires a feature: marks it DEPRECATED. Existing subscriptions retain
   * access; new subscriptions will not see it in the public catalog.
   */
  async deprecateFeature(id: string) {
    await this.getFeature(id);
    return this.prisma.featureCatalog.update({
      where: { id },
      data: { publicationStatus: 'DEPRECATED', isAvailable: false },
    });
  }

  /**
   * Validates that every dependency key in the list exists and is ACTIVE.
   * Throws BadRequestException on the first missing or inactive dependency.
   */
  async validateDependencies(featureKey: string, dependencyKeys: string[]) {
    return this.assertDependenciesActive(featureKey, dependencyKeys);
  }

  private async assertDependenciesActive(
    featureKey: string,
    dependencyKeys: string[],
  ) {
    const unique = Array.from(new Set(dependencyKeys));
    if (unique.length === 0) return;

    const deps = await this.prisma.featureCatalog.findMany({
      where: { key: { in: unique } },
    });
    const found = new Set(deps.map((d: any) => d.key));
    const missing = unique.filter((k) => !found.has(k));
    if (missing.length > 0) {
      throw new BadRequestException(
        `Feature "${featureKey}" depends on unknown feature(s): ${missing.join(', ')}`,
      );
    }
    const inactive = deps.filter((d: any) => d.publicationStatus !== 'ACTIVE');
    if (inactive.length > 0) {
      throw new BadRequestException(
        `Feature "${featureKey}" depends on inactive feature(s): ${inactive.map((d: any) => d.key).join(', ')}`,
      );
    }
  }

  // ---- Feature dependency graph -------------------------------------------

  async addFeatureDependency(
    featureId: string,
    dependsOnId: string,
    required = true,
  ) {
    const [feature, dependsOn] = await Promise.all([
      this.getFeature(featureId),
      this.getFeature(dependsOnId),
    ]);
    if (feature.key === dependsOn.key) {
      throw new BadRequestException(
        'A feature cannot depend on itself.',
      );
    }
    // Prevent circular dependencies.
    const visited = new Set<string>();
    const stack: string[] = [dependsOn.key];
    while (stack.length > 0) {
      const currentKey = stack.pop()!;
      if (currentKey === feature.key) {
        throw new BadRequestException(
          `Adding this dependency would create a circular reference for feature "${feature.key}".`,
        );
      }
      if (visited.has(currentKey)) continue;
      visited.add(currentKey);
      const current = await this.prisma.featureCatalog.findUnique({
        where: { key: currentKey },
      });
      const deps = (current?.requiredDependencies as string[] | null) ?? [];
      for (const d of deps) {
        if (!visited.has(d)) stack.push(d);
      }
    }

    return this.prisma.featureDependency.create({
      data: {
        featureId,
        dependsOnId,
        required,
      },
    });
  }

  async removeFeatureDependency(featureId: string, dependsOnId: string) {
    const dep = await this.prisma.featureDependency.findUnique({
      where: { featureId_dependsOnId: { featureId, dependsOnId } },
    });
    if (!dep) throw new NotFoundException('Feature dependency not found.');
    return this.prisma.featureDependency.delete({
      where: { featureId_dependsOnId: { featureId, dependsOnId } },
    });
  }

  async listFeatureDependencies(featureId: string) {
    await this.getFeature(featureId);
    return this.prisma.featureDependency.findMany({
      where: { featureId },
      include: { dependsOn: true },
    });
  }

  // ---- Add-ons -------------------------------------------------------------

  async createAddOn(input: AddOnInput) {
    this.validateAmount(input.amountMinor);
    if (input.billingType === 'RECURRING' && !input.interval) {
      throw new BadRequestException(
        'Recurring add-ons require a billing interval.',
      );
    }
    return this.prisma.addOn.create({
      data: {
        key: input.key,
        name: input.name,
        description: input.description,
        amount: input.amountMinor,
        currency: (input.currency ?? 'IDR').toUpperCase(),
        billingType: input.billingType,
        interval: input.interval ?? null,
        maxQuantity: input.maxQuantity ?? null,
        isActive: input.isActive ?? true,
      },
    });
  }

  async listAddOns(includeInactive = false) {
    return this.prisma.addOn.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: { key: 'asc' },
    });
  }

  async updateAddOn(id: string, input: Partial<AddOnInput>) {
    const existing = await this.prisma.addOn.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Add-on not found.');
    if (input.amountMinor !== undefined) this.validateAmount(input.amountMinor);
    return this.prisma.addOn.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.amountMinor !== undefined ? { amount: input.amountMinor } : {}),
        ...(input.currency !== undefined
          ? { currency: input.currency.toUpperCase() }
          : {}),
        ...(input.billingType !== undefined ? { billingType: input.billingType } : {}),
        ...(input.interval !== undefined ? { interval: input.interval } : {}),
        ...(input.maxQuantity !== undefined ? { maxQuantity: input.maxQuantity } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
  }

  async setAddOnActive(id: string, isActive: boolean) {
    await this.prisma.addOn.findUnique({ where: { id } }).then((a: unknown) => {
      if (!a) throw new NotFoundException('Add-on not found.');
    });
    return this.prisma.addOn.update({ where: { id }, data: { isActive } });
  }

  /** Phase D: add-on detail for the marketplace. */
  async getAddOn(id: string) {
    const addOn = await this.prisma.addOn.findUnique({ where: { id } });
    if (!addOn) throw new NotFoundException('Add-on not found.');
    const category = ADDON_CATEGORIES[addOn.key];
    const billingTypeCategory = addOnBillingTypeCategory(
      addOn.billingType,
      addOn.interval,
    );
    return {
      ...addOn,
      amountDisplay: formatMinor(Number(addOn.amount), String(addOn.currency)),
      category: category ?? null,
      billingTypeCategory,
    };
  }

  // ---- Public catalog ------------------------------------------------------

  /**
   * Customer-facing catalog: published plan prices only, available features,
   * active add-ons. Draft/archived prices are never exposed.
   */
  async getPublicCatalog() {
    const [plans, features, addOns] = await Promise.all([
      this.prisma.plan.findMany({
        where: { isActive: true },
        include: {
          prices: {
            where: { status: 'PUBLISHED', priceType: 'STANDARD' },
          },
        },
        orderBy: { key: 'asc' },
      }),
      this.prisma.featureCatalog.findMany({
        where: { isAvailable: true },
        orderBy: [{ category: 'asc' }, { key: 'asc' }],
      }),
      this.prisma.addOn.findMany({
        where: { isActive: true },
        orderBy: { key: 'asc' },
      }),
    ]);

    return {
      plans: (plans as Array<Record<string, unknown>>).map((p) => ({
        ...p,
        prices: ((p.prices as Array<Record<string, unknown>>) ?? []).map((price) => ({
          ...price,
          amountDisplay: formatMinor(
            Number(price.amount),
            String(price.currency),
          ),
        })),
      })),
      features: features as Array<Record<string, unknown>>,
      addOns: (addOns as Array<Record<string, unknown>>).map((a) => {
        const key = String(a.key);
        const billingType = a.billingType as 'RECURRING' | 'ONE_TIME';
        const interval = a.interval as 'MONTHLY' | 'YEARLY' | null;
        return {
          ...a,
          amountDisplay: formatMinor(Number(a.amount), String(a.currency)),
          category: ADDON_CATEGORIES[key] ?? null,
          billingTypeCategory: addOnBillingTypeCategory(billingType, interval),
        };
      }),
    };
  }

  // ---- Idempotent seed -----------------------------------------------------

  /**
   * Seeds the editable initial example pricing (Phase 2 §B), the feature
   * catalog (§C) and add-ons (§D) as database data — never as source constants.
   * Safe to run repeatedly.
   */
  async seedInitialPricing() {
    const plans = [
      { key: 'FREE', name: 'Free', billingUnit: 'per_user' },
      { key: 'PRO', name: 'Pro', billingUnit: 'per_user' },
      { key: 'PREMIUM', name: 'Premium', billingUnit: 'per_user' },
      { key: 'ENTERPRISE', name: 'Enterprise', billingUnit: 'per_organization' },
    ];

    for (const plan of plans) {
      await this.upsertPlan(plan);
    }

    // Amounts in minor units (sen/cents). IDR x100, USD x100.
    const prices: PriceInput[] = [
      { planId: 'FREE', currency: 'IDR', interval: 'MONTHLY', amountMinor: 0 },
      { planId: 'PRO', currency: 'IDR', interval: 'MONTHLY', amountMinor: 9_900_000 },
      { planId: 'PRO', currency: 'IDR', interval: 'YEARLY', amountMinor: 99_000_000 },
      { planId: 'PRO', currency: 'USD', interval: 'MONTHLY', amountMinor: 700 },
      { planId: 'PRO', currency: 'USD', interval: 'YEARLY', amountMinor: 7000 },
      { planId: 'PREMIUM', currency: 'IDR', interval: 'MONTHLY', amountMinor: 29_900_000 },
      { planId: 'PREMIUM', currency: 'IDR', interval: 'YEARLY', amountMinor: 299_000_000 },
      { planId: 'PREMIUM', currency: 'USD', interval: 'MONTHLY', amountMinor: 1900 },
      { planId: 'PREMIUM', currency: 'USD', interval: 'YEARLY', amountMinor: 19000 },
      { planId: 'ENTERPRISE', currency: 'IDR', interval: 'MONTHLY', amountMinor: 99_900_000 },
      { planId: 'ENTERPRISE', currency: 'IDR', interval: 'YEARLY', amountMinor: 999_000_000 },
    ];

    const planRows = (await this.prisma.plan.findMany({
      where: { key: { in: plans.map((p) => p.key) } },
    })) as Array<{ id: string; key: string }>;
    const planIdByKey = new Map(planRows.map((p) => [p.key, p.id]));

    for (const price of prices) {
      const planId = planIdByKey.get(price.planId);
      if (!planId) continue;
      await this.upsertPrice({ ...price, planId, status: 'PUBLISHED' });
    }

    await this.seedFeatures();
    await this.seedAddOns();

    return {
      plans: plans.length,
      prices: prices.length,
      features: 33,
      addOns: 9,
      status: 'SEEDED',
    };
  }

  private async upsertPlan(plan: { key: string; name: string; billingUnit: string }) {
    const existing = await this.prisma.plan.findUnique({ where: { key: plan.key } });
    if (existing) {
      await this.prisma.plan.update({
        where: { key: plan.key },
        data: { name: plan.name, billingUnit: plan.billingUnit },
      });
      return existing;
    }
    return this.prisma.plan.create({
      data: {
        key: plan.key,
        name: plan.name,
        billingUnit: plan.billingUnit,
        isActive: true,
      },
    });
  }

  private async upsertPrice(input: PriceInput) {
    const existing = (await this.prisma.planPrice.findFirst({
      where: {
        planId: input.planId,
        currency: input.currency,
        interval: input.interval,
        priceType: 'STANDARD',
        organizationId: null,
      },
    })) as { id: string } | null;

    if (existing) {
      await this.prisma.planPrice.update({
        where: { id: existing.id },
        data: {
          amount: input.amountMinor,
          status: 'PUBLISHED',
        },
      });
      return existing;
    }
    return this.prisma.planPrice.create({
      data: {
        planId: input.planId,
        currency: input.currency,
        interval: input.interval,
        amount: input.amountMinor,
        priceType: 'STANDARD',
        status: 'PUBLISHED',
        version: 1,
      },
    });
  }

  private async seedFeatures() {
    const features: FeatureInput[] = [
      { key: 'POLYGON_MAPPING', name: 'Polygon Mapping', category: 'GIS', meteringType: 'QUOTA', defaultLimits: { max_fields: 100 } },
      { key: 'AREA_CALCULATION', name: 'Area Calculation', category: 'GIS', meteringType: 'NONE' },
      { key: 'FIELD_MANAGEMENT', name: 'Field Management', category: 'GIS', meteringType: 'QUOTA', defaultLimits: { max_fields: 100 } },
      { key: 'ADVANCED_GIS', name: 'Advanced GIS', category: 'GIS', meteringType: 'NONE', requiredDependencies: ['POLYGON_MAPPING'] },
      { key: 'SATELLITE_IMAGERY', name: 'Satellite Imagery', category: 'GIS', meteringType: 'METERED', defaultLimits: { monthly_imagery: 20 } },
      { key: 'NDVI_ANALYSIS', name: 'NDVI Analysis', category: 'GIS', meteringType: 'METERED', requiredDependencies: ['SATELLITE_IMAGERY'] },

      { key: 'FARM_DIGITAL_TWIN', name: 'Farm Digital Twin', category: 'AGRICULTURE', meteringType: 'QUOTA', defaultLimits: { max_farms: 5 } },
      { key: 'CROP_LIFECYCLE', name: 'Crop Lifecycle', category: 'AGRICULTURE', meteringType: 'NONE' },
      { key: 'FARM_OPERATIONS', name: 'Farm Operations', category: 'AGRICULTURE', meteringType: 'NONE' },
      { key: 'INVENTORY_MANAGEMENT', name: 'Inventory Management', category: 'AGRICULTURE', meteringType: 'NONE' },
      { key: 'HARVEST_MANAGEMENT', name: 'Harvest Management', category: 'AGRICULTURE', meteringType: 'NONE' },
      { key: 'SUPPLY_CHAIN_TRACEABILITY', name: 'Supply Chain Traceability', category: 'AGRICULTURE', meteringType: 'NONE' },

      { key: 'AI_ASSISTANT', name: 'AI Assistant', category: 'AI', meteringType: 'METERED', defaultLimits: { monthly_credits: 100 } },
      { key: 'CROP_YIELD_PREDICTION', name: 'Crop Yield Prediction', category: 'AI', meteringType: 'METERED', defaultLimits: { monthly_credits: 50 } },
      { key: 'VEGETATION_ANOMALY_DETECTION', name: 'Vegetation Anomaly Detection', category: 'AI', meteringType: 'METERED', defaultLimits: { monthly_credits: 50 } },
      { key: 'AGRICULTURAL_FORECASTING', name: 'Agricultural Forecasting', category: 'AI', meteringType: 'METERED', defaultLimits: { monthly_credits: 50 } },
      { key: 'ADVANCED_AI_ANALYTICS', name: 'Advanced AI Analytics', category: 'AI', meteringType: 'METERED', defaultLimits: { monthly_credits: 500 } },

      { key: 'BASIC_FINANCE', name: 'Basic Finance', category: 'FINANCE', meteringType: 'NONE' },
      { key: 'ADVANCED_FINANCE', name: 'Advanced Finance', category: 'FINANCE', meteringType: 'NONE', requiredDependencies: ['BASIC_FINANCE'] },
      { key: 'BANK_STATEMENT_IMPORT', name: 'Bank Statement Import', category: 'FINANCE', meteringType: 'NONE', requiredDependencies: ['ADVANCED_FINANCE'] },
      { key: 'BANK_API_CONNECTION', name: 'Bank API Connection', category: 'FINANCE', meteringType: 'QUOTA', defaultLimits: { max_bank_accounts: 2 }, requiredDependencies: ['ADVANCED_FINANCE'] },
      { key: 'AUTOMATIC_RECONCILIATION', name: 'Automatic Reconciliation', category: 'FINANCE', meteringType: 'NONE', requiredDependencies: ['ADVANCED_FINANCE'] },
      { key: 'MULTI_CURRENCY', name: 'Multi-Currency', category: 'FINANCE', meteringType: 'NONE', requiredDependencies: ['ADVANCED_FINANCE'] },
      { key: 'CRYPTO_LEDGER', name: 'Crypto Ledger', category: 'FINANCE', meteringType: 'NONE', requiredDependencies: ['ADVANCED_FINANCE'] },
      { key: 'FINANCE_AI', name: 'Finance AI', category: 'FINANCE', meteringType: 'METERED', defaultLimits: { monthly_credits: 100 }, requiredDependencies: ['ADVANCED_FINANCE'] },

      { key: 'MULTI_FARM', name: 'Multi-Farm', category: 'ENTERPRISE', meteringType: 'QUOTA', defaultLimits: { max_farms: 50 } },
      { key: 'MULTI_ORGANIZATION', name: 'Multi-Organization', category: 'ENTERPRISE', meteringType: 'QUOTA', defaultLimits: { max_organizations: 10 } },
      { key: 'ADVANCED_USER_ROLES', name: 'Advanced User Roles', category: 'ENTERPRISE', meteringType: 'NONE' },
      { key: 'APPROVAL_WORKFLOW', name: 'Approval Workflow', category: 'ENTERPRISE', meteringType: 'NONE' },
      { key: 'CONSOLIDATED_REPORTING', name: 'Consolidated Reporting', category: 'ENTERPRISE', meteringType: 'NONE' },
      { key: 'CUSTOM_INTEGRATIONS', name: 'Custom Integrations', category: 'ENTERPRISE', meteringType: 'NONE' },
      { key: 'PRIORITY_SUPPORT', name: 'Priority Support', category: 'ENTERPRISE', meteringType: 'NONE', isAvailable: false },
    ];

    for (const feature of features) {
      await this.upsertFeature(feature);
    }
  }

  private async upsertFeature(input: FeatureInput) {
    const existing = await this.prisma.featureCatalog.findUnique({
      where: { key: input.key },
    });
    const data = {
      name: input.name,
      description: input.description ?? null,
      category: input.category,
      isAvailable: input.isAvailable ?? true,
      meteringType: input.meteringType ?? 'NONE',
      defaultLimits: (input.defaultLimits ?? {}) as any,
      standaloneAmount: input.standaloneAmountMinor ?? null,
      standaloneCurrency: input.standaloneCurrency ?? null,
      requiredDependencies: (input.requiredDependencies ?? []) as any,
    };
    if (existing) {
      return this.prisma.featureCatalog.update({ where: { key: input.key }, data });
    }
    return this.prisma.featureCatalog.create({ data: { key: input.key, ...data } });
  }

  private async seedAddOns() {
    const addOns: AddOnInput[] = [
      // CAPACITY
      { key: 'additional_farms', name: 'Additional Farms', amountMinor: 2_500_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 100 },
      { key: 'additional_fields', name: 'Additional Fields', amountMinor: 1_000_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 1000 },
      { key: 'additional_users', name: 'Additional Users', amountMinor: 500_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 100 },
      { key: 'additional_storage', name: 'Additional Storage (10 GB)', amountMinor: 250_000, billingType: 'RECURRING', interval: 'MONTHLY' },
      // AI
      { key: 'ai_credits', name: 'AI Credits (1,000)', amountMinor: 1_500_000, billingType: 'ONE_TIME' },
      { key: 'crop_prediction', name: 'Crop Prediction', amountMinor: 1_750_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 12 },
      { key: 'advanced_ai_analytics', name: 'Advanced AI Analytics', amountMinor: 2_250_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 12 },
      // GIS
      { key: 'advanced_gis', name: 'Advanced GIS', amountMinor: 1_250_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 12 },
      { key: 'satellite_imagery', name: 'Satellite Imagery', amountMinor: 3_500_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 24 },
      { key: 'ndvi_analysis', name: 'NDVI Analysis', amountMinor: 1_500_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 24 },
      // FINANCE
      { key: 'advanced_finance', name: 'Advanced Finance', amountMinor: 1_750_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 12 },
      { key: 'bank_connection_capacity', name: 'Bank Connection Capacity', amountMinor: 1_000_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 20 },
      { key: 'automatic_reconciliation', name: 'Automatic Reconciliation', amountMinor: 1_250_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 12 },
      { key: 'multi_currency', name: 'Multi-Currency', amountMinor: 1_000_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 12 },
      { key: 'finance_ai', name: 'Finance AI', amountMinor: 2_000_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 12 },
      // SERVICES
      { key: 'professional_mapping', name: 'Professional Mapping', amountMinor: 15_000_000, billingType: 'ONE_TIME' },
      { key: 'gis_data_processing', name: 'GIS Data Processing', amountMinor: 5_000_000, billingType: 'ONE_TIME' },
      { key: 'enterprise_implementation', name: 'Enterprise Implementation', amountMinor: 25_000_000, billingType: 'ONE_TIME' },
      { key: 'custom_integration', name: 'Custom Integration', amountMinor: 10_000_000, billingType: 'ONE_TIME' },
      // Legacy seeded keys (retained for backwards compatibility)
      { key: 'satellite_processing_quota', name: 'Satellite Processing Quota (1,000 ha)', amountMinor: 3_000_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 24 },
      { key: 'additional_bank_accounts', name: 'Additional Bank Accounts', amountMinor: 750_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 20 },
      { key: 'advanced_financial_reports', name: 'Advanced Financial Reports', amountMinor: 1_250_000, billingType: 'RECURRING', interval: 'MONTHLY', maxQuantity: 12 },
      { key: 'professional_mapping_services', name: 'Professional Mapping Services', amountMinor: 15_000_000, billingType: 'ONE_TIME' },
    ];

    for (const addOn of addOns) {
      const existing = await this.prisma.addOn.findUnique({ where: { key: addOn.key } });
      const data = {
        name: addOn.name,
        description: addOn.description ?? null,
        amount: addOn.amountMinor,
        currency: 'IDR',
        billingType: addOn.billingType,
        interval: addOn.interval ?? null,
        maxQuantity: addOn.maxQuantity ?? null,
        isActive: true,
      };
      if (existing) {
        await this.prisma.addOn.update({ where: { key: addOn.key }, data });
      } else {
        await this.prisma.addOn.create({ data: { key: addOn.key, ...data } });
      }
    }
  }

  // ---- Helpers -------------------------------------------------------------

  private async nextVersion(input: PriceInput): Promise<number> {
    const rows = (await this.prisma.planPrice.findMany({
      where: {
        planId: input.planId,
        currency: input.currency.toUpperCase(),
        interval: input.interval,
        priceType: input.priceType ?? 'STANDARD',
        organizationId: input.organizationId ?? null,
      },
      select: { version: true },
    })) as Array<{ version: number }>;
    return rows.reduce((max, r) => Math.max(max, r.version), 0) + 1;
  }

  private async assertOrganizationExists(organizationId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });
    if (!org) throw new NotFoundException('Organization not found.');
    return org;
  }

  private validateAmount(amountMinor: number) {
    if (!Number.isInteger(amountMinor) || amountMinor < 0) {
      throw new BadRequestException(
        'amountMinor must be a non-negative integer (minor currency units).',
      );
    }
  }

  private assertPlanKey(key: string) {
    if (!key || !/^[A-Z0-9_]+$/.test(key)) {
      throw new BadRequestException(
        'Plan key must be non-empty and contain only A-Z, 0-9 and underscores.',
      );
    }
  }

  /** Normalizes the Plan.features JSON column to a string array of keys. */
  private async readPlanFeatureKeys(planId: string): Promise<string[]> {
    const plan = (await this.prisma.plan.findUnique({
      where: { id: planId },
    })) as { features?: unknown } | null;
    const raw = plan?.features;
    if (Array.isArray(raw)) {
      return raw.filter((k): k is string => typeof k === 'string');
    }
    return [];
  }

  private async assertFeaturesExist(keys: string[]) {
    if (keys.length === 0) return;
    const features = (await this.prisma.featureCatalog.findMany({
      where: { key: { in: keys } },
      select: { key: true },
    })) as Array<{ key: string }>;
    const found = new Set(features.map((f) => f.key));
    const missing = keys.filter((k) => !found.has(k));
    if (missing.length > 0) {
      throw new BadRequestException(
        `Unknown feature key(s): ${missing.join(', ')}`,
      );
    }
  }

  private validatePlanLimits(limits: PlanLimits) {
    for (const [resource, value] of Object.entries(limits)) {
      if (value === undefined) continue;
      if (!Number.isInteger(value) || (value as number) < 0) {
        throw new BadRequestException(
          `Limit "${resource}" must be a non-negative integer.`,
        );
      }
    }
  }
}