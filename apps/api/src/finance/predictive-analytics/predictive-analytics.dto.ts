export type PredictionType =
  | 'CHURN_RISK'
  | 'RENEWAL_LIKELIHOOD'
  | 'REVENUE_ANOMALY'
  | 'INVENTORY_DEMAND'
  | 'STOCKOUT_RISK'
  | 'SLA_BREACH_RISK'
  | 'ANOMALY_DETECTION';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type PredictionResult = {
  id: string;
  organizationId: string;
  type: PredictionType;
  entityId: string;
  entityType: string;
  riskLevel: RiskLevel;
  probability: number;
  confidence: number;
  factors: Array<{ name: string; impact: number; direction: 'POSITIVE' | 'NEGATIVE' }>;
  prediction: string;
  recommendedAction: string | null;
  validUntil: string;
  createdAt: string;
};

export type ChurnRiskDto = {
  subscriptionId?: string;
  includeAll?: boolean;
};

export type ChurnRiskResult = {
  organizationId: string;
  assessedAt: string;
  totalSubscriptions: number;
  atRiskCount: number;
  highRiskCount: number;
  predictions: PredictionResult[];
};

export type RenewalLikelihoodDto = {
  subscriptionId?: string;
};

export type RenewalLikelihoodResult = {
  organizationId: string;
  assessedAt: string;
  totalSubscriptions: number;
  likelyToRenew: number;
  atRiskOfNonRenewal: number;
  predictions: PredictionResult[];
};

export type RevenueAnomalyDto = {
  from: string;
  to: string;
  currency?: string;
  sensitivity?: number;
};

export type RevenueAnomalyResult = {
  organizationId: string;
  from: string;
  to: string;
  currency: string;
  anomalyCount: number;
  totalAnomalyAmount: number;
  anomalies: Array<{
    id: string;
    period: string;
    expectedAmount: number;
    actualAmount: number;
    deviation: number;
    deviationPercent: number;
    severity: RiskLevel;
    description: string;
  }>;
};

export type InventoryDemandDto = {
  materialId?: string;
  from?: string;
  to?: string;
  forecastWeeks?: number;
};

export type InventoryDemandResult = {
  organizationId: string;
  materialId: string | null;
  materialName: string | null;
  forecastWeeks: number;
  currentStock: number;
  averageWeeklyDemand: number;
  projectedDemand: number;
  stockoutRisk: RiskLevel;
  recommendedReorderQuantity: number;
  estimatedStockoutDate: string | null;
};

export type StockoutRiskDto = {
  includeAll?: boolean;
};

export type StockoutRiskResult = {
  organizationId: string;
  assessedAt: string;
  totalMaterials: number;
  atRiskCount: number;
  criticalCount: number;
  risks: Array<{
    materialId: string;
    materialName: string;
    currentStock: number;
    weeklyDemand: number;
    weeksOfStock: number;
    riskLevel: RiskLevel;
    estimatedStockoutDate: string | null;
  }>;
};

export type SLABreachRiskDto = {
  ticketId?: string;
  includeAll?: boolean;
};

export type SLABreachRiskResult = {
  organizationId: string;
  assessedAt: string;
  totalTickets: number;
  atRiskCount: number;
  highRiskCount: number;
  predictions: Array<{
    ticketId: string;
    ticketTitle: string | null;
    slaDeadline: string | null;
    hoursRemaining: number | null;
    breachProbability: number;
    riskLevel: RiskLevel;
    factors: string[];
  }>;
};

export type AnomalyDetectionDto = {
  organizationId: string;
  entityType: string;
  from: string;
  to: string;
  sensitivity?: number;
};

export type AnomalyDetectionResult = {
  organizationId: string;
  entityType: string;
  from: string;
  to: string;
  anomalyCount: number;
  anomalies: Array<{
    id: string;
    entityId: string;
    entityType: string;
    fieldName: string;
    expectedValue: number | null;
    actualValue: number | null;
    deviationScore: number;
    severity: RiskLevel;
    detectedAt: string;
    description: string;
  }>;
};

export type PredictiveOverviewDto = {
};

export type PredictiveOverviewResult = {
  organizationId: string;
  assessedAt: string;
  churnRisk: {
    total: number;
    atRisk: number;
    highRisk: number;
  };
  renewalLikelihood: {
    total: number;
    likelyToRenew: number;
    atRisk: number;
  };
  revenueAnomalies: {
    count: number;
    totalAmount: number;
  };
  stockoutRisks: {
    total: number;
    atRisk: number;
    critical: number;
  };
  slaBreachRisks: {
    total: number;
    atRisk: number;
    highRisk: number;
  };
};
