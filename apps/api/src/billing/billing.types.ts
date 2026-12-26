export const BillingPlans = {
  FREE: 'FREE',
  PRO: 'PRO',
  ENTERPRISE: 'ENTERPRISE',
} as const;

export type BillingPlan = (typeof BillingPlans)[keyof typeof BillingPlans];

export const BillingFeatures = {
  DASHBOARD: 'dashboard',
  FIELD_PLOTS: 'field_plots',
  SATELLITE_IMAGERY: 'satellite_imagery',
  AI_INSIGHTS: 'ai_insights',
  ADVANCED_REPORTS: 'advanced_reports',
  TEAM_COLLABORATION: 'team_collaboration',
  API_ACCESS: 'api_access',
  OFFLINE_SYNC: 'offline_sync',
} as const;

export type BillingFeature =
  (typeof BillingFeatures)[keyof typeof BillingFeatures];

export const SubscriptionStatuses = {
  ACTIVE: 'ACTIVE',
  TRIAL: 'TRIAL',
  PAST_DUE: 'PAST_DUE',
  CANCELLED: 'CANCELLED',
} as const;

export type SubscriptionStatus =
  (typeof SubscriptionStatuses)[keyof typeof SubscriptionStatuses];

export type PlanDefinition = {
  plan: BillingPlan;
  name: string;
  price: number;
  currency: string;
  billingCycle: string;
  billingUnit: 'per_user' | 'per_organization';
  description: string;
  features: BillingFeature[];
  maxOrganizations?: number;
  maxFieldPlots?: number;
  areaPricing?: {
    includedHectares: number;
    additionalHectaresPerStep: number;
    surchargePerStep: number;
  };
};

export type SubscriptionRecord = {
  id?: string;
  userId?: string;
  organizationId?: string;
  plan: BillingPlan;
  status: SubscriptionStatus;
  features: BillingFeature[];
  nextBillingDate: string;
  areaHectares?: number;
  createdAt: string;
  updatedAt: string;
};

export const PLAN_DEFINITIONS: Record<BillingPlan, PlanDefinition> = {
  [BillingPlans.FREE]: {
    plan: BillingPlans.FREE,
    name: 'Free',
    price: 0,
    currency: 'IDR',
    billingCycle: 'monthly',
    billingUnit: 'per_user',
    description: 'Paket awal untuk mencoba pemetaan dan pengelolaan lahan.',
    features: [BillingFeatures.DASHBOARD, BillingFeatures.FIELD_PLOTS],
    maxFieldPlots: 20,
  },
  [BillingPlans.PRO]: {
    plan: BillingPlans.PRO,
    name: 'Individu',
    price: 2_500_000,
    currency: 'IDR',
    billingCycle: 'monthly',
    billingUnit: 'per_user',
    description: 'Paket bulanan untuk satu pengguna individu.',
    features: [
      BillingFeatures.DASHBOARD,
      BillingFeatures.FIELD_PLOTS,
      BillingFeatures.SATELLITE_IMAGERY,
      BillingFeatures.AI_INSIGHTS,
      BillingFeatures.ADVANCED_REPORTS,
    ],
    maxFieldPlots: 500,
    maxOrganizations: 3,
  },
  [BillingPlans.ENTERPRISE]: {
    plan: BillingPlans.ENTERPRISE,
    name: 'Korporasi',
    price: 4_500_000,
    currency: 'IDR',
    billingCycle: 'monthly',
    billingUnit: 'per_organization',
    description: 'Paket korporasi termasuk 1.000 ha pertama.',
    features: [
      BillingFeatures.DASHBOARD,
      BillingFeatures.FIELD_PLOTS,
      BillingFeatures.SATELLITE_IMAGERY,
      BillingFeatures.AI_INSIGHTS,
      BillingFeatures.ADVANCED_REPORTS,
      BillingFeatures.TEAM_COLLABORATION,
      BillingFeatures.API_ACCESS,
      BillingFeatures.OFFLINE_SYNC,
    ],
    maxFieldPlots: 5000,
    maxOrganizations: 25,
    areaPricing: {
      includedHectares: 1000,
      additionalHectaresPerStep: 1000,
      surchargePerStep: 500_000,
    },
  },
};

export function calculatePlanQuote(
  plan: BillingPlan,
  areaHectares?: number,
) {
  const definition = PLAN_DEFINITIONS[plan];
  if (!definition.areaPricing) {
    return {
      plan,
      name: definition.name,
      currency: definition.currency,
      billingCycle: definition.billingCycle,
      billingUnit: definition.billingUnit,
      baseAmount: definition.price,
      amount: definition.price,
      areaHectares,
      additionalAreaSteps: 0,
      surcharge: 0,
    };
  }

  if (
    areaHectares === undefined ||
    !Number.isFinite(areaHectares) ||
    areaHectares <= 0
  ) {
    throw new Error('A positive areaHectares value is required for a corporate quote.');
  }

  const additionalHectares = Math.max(
    0,
    areaHectares - definition.areaPricing.includedHectares,
  );
  const additionalAreaSteps = Math.ceil(
    additionalHectares / definition.areaPricing.additionalHectaresPerStep,
  );
  const surcharge =
    additionalAreaSteps * definition.areaPricing.surchargePerStep;

  return {
    plan,
    name: definition.name,
    currency: definition.currency,
    billingCycle: definition.billingCycle,
    billingUnit: definition.billingUnit,
    baseAmount: definition.price,
    amount: definition.price + surcharge,
    areaHectares,
    includedAreaHectares: definition.areaPricing.includedHectares,
    additionalHectaresPerStep:
      definition.areaPricing.additionalHectaresPerStep,
    additionalAreaSteps,
    surcharge,
  };
}
