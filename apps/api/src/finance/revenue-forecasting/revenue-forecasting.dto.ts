export type ForecastMethod = 'MOVING_AVERAGE' | 'LINEAR_GROWTH' | 'SUBSCRIPTION_BASED' | 'SEASONAL';

export type ForecastScenario = 'CONSERVATIVE' | 'MODERATE' | 'OPTIMISTIC';

export type ForecastPeriod = {
  period: string;
  start: string;
  end: string;
  forecastAmount: number;
  actualAmount: number | null;
  variance: number | null;
  variancePercent: number | null;
  currency: string;
};

export type CreateRevenueForecastDto = {
  from: string;
  to: string;
  method?: ForecastMethod;
  scenario?: ForecastScenario;
  currency?: string;
  groupBy?: 'MONTH' | 'QUARTER';
  growthRate?: number;
};

export type RevenueForecastResult = {
  id: string;
  organizationId: string;
  from: string;
  to: string;
  method: ForecastMethod;
  scenario: ForecastScenario;
  currency: string;
  totalForecast: number;
  totalActual: number;
  totalVariance: number;
  averageAccuracy: number;
  periods: ForecastPeriod[];
  createdAt: string;
};

export type RevenueForecastQueryDto = {
  from?: string;
  to?: string;
  method?: ForecastMethod;
  scenario?: ForecastScenario;
  currency?: string;
  skip?: number;
  take?: number;
};

export type RevenueForecastListResult = {
  items: RevenueForecastResult[];
  total: number;
  skip: number;
  take: number;
};

export type ForecastAccuracyDto = {
  forecastId: string;
  actualRevenue: number;
  measuredAt: string;
};

export type ForecastAccuracyResult = {
  forecastId: string;
  forecastAmount: number;
  actualAmount: number;
  variance: number;
  variancePercent: number;
  accuracyPercent: number;
  measuredAt: string;
};

export type SubscriptionForecastDto = {
  from: string;
  to: string;
  currency?: string;
  includeChurn?: boolean;
  churnRate?: number;
};

export type SubscriptionForecastResult = {
  currency: string;
  from: string;
  to: string;
  projectedMrr: number;
  projectedArr: number;
  activeSubscriptions: number;
  projectedChurned: number;
  projectedNew: number;
  netRetentionRate: number;
  byPeriod: Array<{
    period: string;
    mrr: number;
    arr: number;
    activeCount: number;
    currency: string;
  }>;
};

export type ActualVsForecastDto = {
  from: string;
  to: string;
  currency?: string;
};

export type ActualVsForecastResult = {
  currency: string;
  from: string;
  to: string;
  totalActual: number;
  totalForecast: number;
  variance: number;
  variancePercent: number;
  accuracyPercent: number;
  byPeriod: Array<{
    period: string;
    actual: number;
    forecast: number;
    variance: number;
    variancePercent: number | null;
    currency: string;
  }>;
};
