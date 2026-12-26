import { IsOptional, IsEnum, IsInt, Min, Max } from 'class-validator';

export enum ExecutiveDashboardMetric {
  CUSTOMER_HEALTH = 'customer_health',
  CHURN_RISK = 'churn_risk',
  ENGAGEMENT = 'engagement',
  SLA_PERFORMANCE = 'sla_performance',
  SUPPORT_VOLUME = 'support_volume',
  INTEGRATION_HEALTH = 'integration_health',
  REVENUE_RISK = 'revenue_risk',
}

export type ExecutiveDashboardType = {
  organizationId: string;
  totalCustomers: number;
  activeCustomers: number;
  atRiskCustomers: number;
  churnedCustomers: number;
  averageHealthScore: number;
  churnRiskDistribution: Record<string, number>;
  engagementScoreDistribution: Record<string, number>;
  slaComplianceRate: number;
  totalSupportTickets: number;
  openSupportTickets: number;
  averageResponseTimeMinutes: number;
  slaBreachCount: number;
  aiAnalysisCount: number;
  aiFallbackCount: number;
  totalIntegrations: number;
  connectedIntegrations: number;
  errorIntegrations: number;
  totalSuccessPlans: number;
  activeSuccessPlans: number;
  overdueTasks: number;
  generatedAt: string;
};

export type ExecutiveDashboardWidgetType = {
  id: string;
  title: string;
  type: ExecutiveDashboardMetric;
  value: number;
  trend: 'up' | 'down' | 'stable';
  changePercent: number;
  data: Record<string, unknown>;
};
