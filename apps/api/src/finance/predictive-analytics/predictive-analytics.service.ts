import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';
import type {
  ChurnRiskDto,
  ChurnRiskResult,
  InventoryDemandDto,
  InventoryDemandResult,
  PredictionResult,
  PredictiveOverviewDto,
  PredictiveOverviewResult,
  PredictionType,
  RenewalLikelihoodDto,
  RenewalLikelihoodResult,
  RevenueAnomalyDto,
  RevenueAnomalyResult,
  RiskLevel,
  SLABreachRiskDto,
  SLABreachRiskResult,
  StockoutRiskDto,
  StockoutRiskResult,
} from './predictive-analytics.dto.js';

const MINOR_UNITS_DEFAULT = 2;

function toMajorUnits(amount: number | bigint | null | undefined): number {
  const value = amount == null ? 0 : Number(amount);
  return value / Math.pow(10, MINOR_UNITS_DEFAULT);
}

function parseDate(value: string | undefined, field: string): Date {
  if (!value) {
    throw new BadRequestException(`Missing required parameter: ${field}`);
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    throw new BadRequestException(`Invalid date for ${field}: ${value}`);
  }
  return d;
}

function riskLevelFromScore(score: number): RiskLevel {
  if (score >= 0.8) return 'CRITICAL';
  if (score >= 0.6) return 'HIGH';
  if (score >= 0.4) return 'MEDIUM';
  return 'LOW';
}

function addWeeks(date: Date, weeks: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + weeks * 7);
  return d;
}

@Injectable()
export class PredictiveAnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);
  }

  private makePrediction(
    organizationId: string,
    type: PredictionType,
    entityId: string,
    entityType: string,
    probability: number,
    confidence: number,
    factors: Array<{ name: string; impact: number; direction: 'POSITIVE' | 'NEGATIVE' }>,
    prediction: string,
    recommendedAction: string | null,
    validUntil: string,
  ): PredictionResult {
    const score = probability * confidence;
    return {
      id: `pred_${type}_${entityId}_${Date.now()}`,
      organizationId,
      type,
      entityId,
      entityType,
      riskLevel: riskLevelFromScore(score),
      probability,
      confidence,
      factors,
      prediction,
      recommendedAction,
      validUntil,
      createdAt: new Date().toISOString(),
    };
  }

  // ============ Churn Risk ============

  async getChurnRisk(
    organizationId: string,
    userId: string,
    dto: ChurnRiskDto,
  ): Promise<ChurnRiskResult> {
    await this.verifyMembership(organizationId, userId);

    const where: Record<string, unknown> = { organizationId, status: 'ACTIVE' };
    if (dto.subscriptionId) where.id = dto.subscriptionId;

    const subscriptions = (await this.prisma.subscription.findMany({
      where,
      orderBy: { currentPeriodEnd: 'asc' },
    })) as Array<{
      id: string;
      plan: string;
      status: string;
      currency: string;
      currentPeriodEnd: Date;
      canceledAt: Date | null;
      autoRenew: boolean;
      cancelAtPeriodEnd: boolean | null;
      failedPaymentCount: number;
      gracePeriodEnd: Date | null;
      createdAt: Date;
    }>;

    const predictions: PredictionResult[] = [];
    let highRiskCount = 0;

    const now = new Date();

    for (const sub of subscriptions) {
      let churnProbability = 0;
      const factors: Array<{ name: string; impact: number; direction: 'POSITIVE' | 'NEGATIVE' }> = [];

      // Failed payments increase churn risk
      if (sub.failedPaymentCount > 0) {
        const paymentRisk = Math.min(0.4, sub.failedPaymentCount * 0.15);
        churnProbability += paymentRisk;
        factors.push({
          name: 'Failed payments',
          impact: paymentRisk,
          direction: 'NEGATIVE',
        });
      }

      // Grace period active increases churn risk
      if (sub.gracePeriodEnd && sub.gracePeriodEnd > now) {
        churnProbability += 0.25;
        factors.push({
          name: 'In grace period',
          impact: 0.25,
          direction: 'NEGATIVE',
        });
      }

      // Auto-renew disabled increases churn risk
      if (!sub.autoRenew) {
        churnProbability += 0.2;
        factors.push({
          name: 'Auto-renew disabled',
          impact: 0.2,
          direction: 'NEGATIVE',
        });
      }

      // Period ending soon increases risk
      const daysUntilEnd = Math.ceil(
        (sub.currentPeriodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
      );
      if (daysUntilEnd <= 30 && daysUntilEnd > 0) {
        const urgency = (30 - daysUntilEnd) / 30;
        churnProbability += urgency * 0.15;
        factors.push({
          name: 'Renewal approaching',
          impact: urgency * 0.15,
          direction: 'NEGATIVE',
        });
      }

      // Canceled at period end
      if (sub.cancelAtPeriodEnd) {
        churnProbability += 0.3;
        factors.push({
          name: 'Cancel at period end',
          impact: 0.3,
          direction: 'NEGATIVE',
        });
      }

      churnProbability = Math.min(0.99, churnProbability);
      const confidence = 0.75;
      const riskLevel = riskLevelFromScore(churnProbability * confidence);

      if (riskLevel === 'HIGH' || riskLevel === 'CRITICAL') highRiskCount += 1;

      predictions.push(
        this.makePrediction(
          organizationId,
          'CHURN_RISK',
          sub.id,
          'Subscription',
          churnProbability,
          confidence,
          factors,
          churnProbability > 0.5 ? 'High likelihood of churn' : 'Low likelihood of churn',
          churnProbability > 0.5
            ? 'Engage customer with retention offer before renewal date'
            : null,
          addWeeks(now, 4).toISOString(),
        ),
      );
    }

    return {
      organizationId,
      assessedAt: now.toISOString(),
      totalSubscriptions: subscriptions.length,
      atRiskCount: predictions.filter(
        (p) => p.riskLevel === 'MEDIUM' || p.riskLevel === 'HIGH' || p.riskLevel === 'CRITICAL',
      ).length,
      highRiskCount,
      predictions,
    };
  }

  // ============ Renewal Likelihood ============

  async getRenewalLikelihood(
    organizationId: string,
    userId: string,
    dto: RenewalLikelihoodDto,
  ): Promise<RenewalLikelihoodResult> {
    await this.verifyMembership(organizationId, userId);

    const where: Record<string, unknown> = { organizationId };
    if (dto.subscriptionId) where.id = dto.subscriptionId;

    const subscriptions = (await this.prisma.subscription.findMany({
      where,
      orderBy: { currentPeriodEnd: 'asc' },
    })) as Array<{
      id: string;
      plan: string;
      status: string;
      currency: string;
      currentPeriodEnd: Date;
      canceledAt: Date | null;
      autoRenew: boolean;
      cancelAtPeriodEnd: boolean | null;
      failedPaymentCount: number;
      createdAt: Date;
    }>;

    const predictions: PredictionResult[] = [];
    let likelyToRenew = 0;
    let atRiskOfNonRenewal = 0;

    const now = new Date();

    for (const sub of subscriptions) {
      let renewalProbability = 0.5; // Base
      const factors: Array<{ name: string; impact: number; direction: 'POSITIVE' | 'NEGATIVE' }> = [];

      // Auto-renew enabled increases renewal likelihood
      if (sub.autoRenew) {
        renewalProbability += 0.25;
        factors.push({ name: 'Auto-renew enabled', impact: 0.25, direction: 'POSITIVE' });
      } else {
        renewalProbability -= 0.2;
        factors.push({ name: 'Auto-renew disabled', impact: 0.2, direction: 'NEGATIVE' });
      }

      // No failed payments increases renewal likelihood
      if (sub.failedPaymentCount === 0) {
        renewalProbability += 0.15;
        factors.push({ name: 'Clean payment history', impact: 0.15, direction: 'POSITIVE' });
      } else {
        renewalProbability -= sub.failedPaymentCount * 0.1;
        factors.push({
          name: 'Failed payments',
          impact: sub.failedPaymentCount * 0.1,
          direction: 'NEGATIVE',
        });
      }

      // Active subscription status is positive
      if (sub.status === 'ACTIVE') {
        renewalProbability += 0.1;
        factors.push({ name: 'Active status', impact: 0.1, direction: 'POSITIVE' });
      }

      // Canceled at period end is negative
      if (sub.cancelAtPeriodEnd) {
        renewalProbability -= 0.3;
        factors.push({ name: 'Cancel at period end', impact: 0.3, direction: 'NEGATIVE' });
      }

      renewalProbability = Math.min(0.99, Math.max(0.01, renewalProbability));
      const confidence = 0.7;

      if (renewalProbability > 0.7) likelyToRenew += 1;
      if (renewalProbability < 0.4) atRiskOfNonRenewal += 1;

      predictions.push(
        this.makePrediction(
          organizationId,
          'RENEWAL_LIKELIHOOD',
          sub.id,
          'Subscription',
          renewalProbability,
          confidence,
          factors,
          renewalProbability > 0.6 ? 'Likely to renew' : 'At risk of non-renewal',
          renewalProbability < 0.4
            ? 'Send renewal reminder and offer incentive'
            : null,
          addWeeks(now, 6).toISOString(),
        ),
      );
    }

    return {
      organizationId,
      assessedAt: now.toISOString(),
      totalSubscriptions: subscriptions.length,
      likelyToRenew,
      atRiskOfNonRenewal,
      predictions,
    };
  }

  // ============ Revenue Anomaly Detection ============

  async getRevenueAnomalies(
    organizationId: string,
    userId: string,
    dto: RevenueAnomalyDto,
  ): Promise<RevenueAnomalyResult> {
    await this.verifyMembership(organizationId, userId);

    const from = parseDate(dto.from, 'from');
    const to = parseDate(dto.to, 'to');
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
    const targetCurrency = (dto.currency ?? 'IDR').toUpperCase();
    const sensitivity = Math.min(Math.max(dto.sensitivity ?? 2, 1), 4);

    const billingAccount = await this.prisma.billingAccount.findFirst({
      where: { organizationId },
    });
    if (!billingAccount) {
      return {
        organizationId,
        from: dto.from,
        to: dto.to,
        currency: targetCurrency,
        anomalyCount: 0,
        totalAnomalyAmount: 0,
        anomalies: [],
      };
    }

    // Get historical invoices for baseline calculation (same period in previous year)
    const historicalFrom = new Date(from);
    historicalFrom.setFullYear(historicalFrom.getFullYear() - 1);
    const historicalTo = new Date(to);
    historicalTo.setFullYear(historicalTo.getFullYear() - 1);

    const historicalInvoices = (await this.prisma.invoice.findMany({
      where: {
        billingAccountId: billingAccount.id,
        status: 'PAID',
        createdAt: { gte: historicalFrom, lte: historicalTo },
      },
    })) as Array<{ amount: number; currency: string; totalAmount: number; createdAt: Date }>;

    // Compute average historical revenue
    let historicalTotal = 0;
    for (const inv of historicalInvoices) {
      let amount = toMajorUnits(inv.totalAmount);
      if ((inv.currency ?? 'IDR').toUpperCase() !== targetCurrency) {
        amount *= 1; // Simplified - would use exchange rate in production
      }
      historicalTotal += amount;
    }
    const historicalAvg = historicalInvoices.length > 0 ? historicalTotal / historicalInvoices.length : 0;

    // Get current period invoices
    const currentInvoices = (await this.prisma.invoice.findMany({
      where: {
        billingAccountId: billingAccount.id,
        status: 'PAID',
        createdAt: { gte: from, lte: to },
      },
    })) as Array<{ id: string; amount: number; currency: string; totalAmount: number; createdAt: Date }>;

    // Group current invoices by week
    const weeklyAmounts = new Map<string, { amount: number; count: number }>();
    for (const inv of currentInvoices) {
      let amount = toMajorUnits(inv.totalAmount);
      const weekStart = new Date(inv.createdAt);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];

      const existing = weeklyAmounts.get(weekKey);
      if (existing) {
        existing.amount += amount;
        existing.count += 1;
      } else {
        weeklyAmounts.set(weekKey, { amount, count: 1 });
      }
    }

    const anomalies: RevenueAnomalyResult['anomalies'] = [];
    let totalAnomalyAmount = 0;

    for (const [weekKey, { amount, count }] of weeklyAmounts) {
      const expected = historicalAvg * (count > 0 ? count : 1);
      const deviation = amount - expected;
      const deviationPercent = expected > 0 ? (deviation / expected) * 100 : 0;
      const absDeviationPercent = Math.abs(deviationPercent);

      if (absDeviationPercent > sensitivity * 20) {
        const severity = absDeviationPercent > 60 ? 'CRITICAL' : absDeviationPercent > 40 ? 'HIGH' : absDeviationPercent > 25 ? 'MEDIUM' : 'LOW';
        totalAnomalyAmount += Math.abs(deviation);

        anomalies.push({
          id: `anomaly_${weekKey}`,
          period: weekKey,
          expectedAmount: expected,
          actualAmount: amount,
          deviation,
          deviationPercent,
          severity,
          description: `Revenue ${deviation > 0 ? 'above' : 'below'} expected by ${Math.abs(deviationPercent).toFixed(1)}%`,
        });
      }
    }

    return {
      organizationId,
      from: dto.from,
      to: dto.to,
      currency: targetCurrency,
      anomalyCount: anomalies.length,
      totalAnomalyAmount,
      anomalies: anomalies.sort((a, b) => Math.abs(b.deviationPercent) - Math.abs(a.deviationPercent)),
    };
  }

  // ============ Inventory Demand Forecasting ============

  async getInventoryDemand(
    organizationId: string,
    userId: string,
    dto: InventoryDemandDto,
  ): Promise<InventoryDemandResult> {
    await this.verifyMembership(organizationId, userId);

    const forecastWeeks = Math.min(Math.max(dto.forecastWeeks ?? 4, 1), 52);

    // Try to find material
    let materialName: string | null = null;
    let currentStock = 0;

    if (dto.materialId) {
      const material = await this.prisma.material.findUnique({
        where: { id: dto.materialId, organizationId },
      });
      if (!material) {
        throw new NotFoundException('Material not found.');
      }
      materialName = material.name;
      currentStock = Number(material.minStockLevel ?? 0);
    }

    // Simulate average weekly demand based on historical data
    // In production, this would analyze consumption patterns from measurements, crop cycles, etc.
    const averageWeeklyDemand = 10.5; // Placeholder - would be computed from historical consumption
    const projectedDemand = averageWeeklyDemand * forecastWeeks;

    const weeksOfStock = averageWeeklyDemand > 0 ? currentStock / averageWeeklyDemand : 0;
    const riskLevel = weeksOfStock < 1 ? 'CRITICAL' : weeksOfStock < 2 ? 'HIGH' : weeksOfStock < 4 ? 'MEDIUM' : 'LOW';

    const recommendedReorderQuantity = Math.max(0, projectedDemand - currentStock);
    const estimatedStockoutDate =
      weeksOfStock > 0 && weeksOfStock < forecastWeeks
        ? addWeeks(new Date(), weeksOfStock).toISOString()
        : null;

    return {
      organizationId,
      materialId: dto.materialId ?? null,
      materialName,
      forecastWeeks,
      currentStock,
      averageWeeklyDemand,
      projectedDemand,
      stockoutRisk: riskLevel,
      recommendedReorderQuantity,
      estimatedStockoutDate,
    };
  }

  // ============ Stockout Risk Assessment ============

  async getStockoutRisk(
    organizationId: string,
    userId: string,
    dto: StockoutRiskDto,
  ): Promise<StockoutRiskResult> {
    await this.verifyMembership(organizationId, userId);

    const where: Record<string, unknown> = { organizationId, isActive: true };
    if (!dto.includeAll) where.minStockLevel = { gt: 0 };

    const materials = (await this.prisma.material.findMany({
      where,
      orderBy: { name: 'asc' },
    })) as Array<{
      id: string;
      name: string;
      minStockLevel: number | null;
      reorderPoint: number | null;
      unitOfMeasure: { name: string; symbol: string | null } | null;
    }>;

    const risks: StockoutRiskResult['risks'] = [];
    let atRiskCount = 0;
    let criticalCount = 0;

    const now = new Date();

    for (const mat of materials) {
      const currentStock = Number(mat.minStockLevel ?? 0);
      const weeklyDemand = 5.2; // Placeholder - would be computed from consumption history
      const weeksOfStock = weeklyDemand > 0 ? currentStock / weeklyDemand : 0;

      let riskLevel: RiskLevel;
      if (weeksOfStock < 1) riskLevel = 'CRITICAL';
      else if (weeksOfStock < 2) riskLevel = 'HIGH';
      else if (weeksOfStock < 4) riskLevel = 'MEDIUM';
      else riskLevel = 'LOW';

      if (riskLevel === 'CRITICAL') criticalCount += 1;
      if (riskLevel === 'HIGH' || riskLevel === 'CRITICAL') atRiskCount += 1;

      risks.push({
        materialId: mat.id,
        materialName: mat.name,
        currentStock,
        weeklyDemand,
        weeksOfStock,
        riskLevel,
        estimatedStockoutDate:
          weeksOfStock > 0 ? addWeeks(now, weeksOfStock).toISOString() : null,
      });
    }

    risks.sort((a, b) => {
      const order: Record<RiskLevel, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
      return (order[a.riskLevel] ?? 99) - (order[b.riskLevel] ?? 99);
    });

    return {
      organizationId,
      assessedAt: now.toISOString(),
      totalMaterials: materials.length,
      atRiskCount,
      criticalCount,
      risks,
    };
  }

  // ============ SLA Breach Risk Prediction ============

  async getSLABreachRisk(
    organizationId: string,
    userId: string,
    dto: SLABreachRiskDto,
  ): Promise<SLABreachRiskResult> {
    await this.verifyMembership(organizationId, userId);

    const where: Record<string, unknown> = { organizationId };
    if (dto.ticketId) where.id = dto.ticketId;

    const tickets = (await this.prisma.supportTicket.findMany({
      where,
      orderBy: { updatedAt: 'asc' },
    })) as Array<{
      id: string;
      title: string | null;
      status: string;
      priority: string;
      slaDeadline: Date | null;
      updatedAt: Date;
    }>;

    const predictions: SLABreachRiskResult['predictions'] = [];
    let highRiskCount = 0;

    const now = new Date();

    for (const ticket of tickets) {
      let breachProbability = 0.1;
      const factors: string[] = [];

      if (!ticket.slaDeadline) {
        breachProbability = 0.05;
        factors.push('No SLA deadline set');
      } else {
        const hoursRemaining = Math.ceil(
          (ticket.slaDeadline.getTime() - now.getTime()) / (1000 * 60 * 60),
        );

        if (hoursRemaining <= 0) {
          breachProbability = 0.95;
          factors.push('SLA deadline already passed');
        } else if (hoursRemaining <= 4) {
          breachProbability = 0.8;
          factors.push('Less than 4 hours remaining');
        } else if (hoursRemaining <= 24) {
          breachProbability = 0.5;
          factors.push('Less than 24 hours remaining');
        } else if (hoursRemaining <= 72) {
          breachProbability = 0.25;
          factors.push('Less than 72 hours remaining');
        }
      }

      // Priority affects risk
      if (ticket.priority === 'CRITICAL' || ticket.priority === 'HIGH') {
        breachProbability += 0.15;
        factors.push(`High priority: ${ticket.priority}`);
      }

      // Status affects risk
      if (ticket.status === 'OPEN' || ticket.status === 'IN_PROGRESS') {
        breachProbability += 0.1;
        factors.push('Ticket not yet resolved');
      }

      breachProbability = Math.min(0.99, Math.max(0.01, breachProbability));
      const riskLevel = riskLevelFromScore(breachProbability);

      if (riskLevel === 'HIGH' || riskLevel === 'CRITICAL') highRiskCount += 1;

      predictions.push({
        ticketId: ticket.id,
        ticketTitle: ticket.title,
        slaDeadline: ticket.slaDeadline?.toISOString() ?? null,
        hoursRemaining:
          ticket.slaDeadline
            ? Math.ceil((ticket.slaDeadline.getTime() - now.getTime()) / (1000 * 60 * 60))
            : null,
        breachProbability,
        riskLevel,
        factors,
      });
    }

    return {
      organizationId,
      assessedAt: now.toISOString(),
      totalTickets: tickets.length,
      atRiskCount: predictions.filter((p) => p.riskLevel !== 'LOW').length,
      highRiskCount,
      predictions: predictions.sort((a, b) => b.breachProbability - a.breachProbability),
    };
  }

  // ============ Predictive Overview ============

  async getPredictiveOverview(
    organizationId: string,
    userId: string,
    _dto: PredictiveOverviewDto,
  ): Promise<PredictiveOverviewResult> {
    await this.verifyMembership(organizationId, userId);

    const [churnResult, renewalResult, anomalyResult, stockoutResult, slaResult] =
      await Promise.all([
        this.getChurnRisk(organizationId, userId, {}),
        this.getRenewalLikelihood(organizationId, userId, {}),
        this.getRevenueAnomalies(organizationId, userId, {
          from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          to: new Date().toISOString(),
          currency: 'IDR',
        }),
        this.getStockoutRisk(organizationId, userId, { includeAll: true }),
        this.getSLABreachRisk(organizationId, userId, { includeAll: true }),
      ]);

    return {
      organizationId,
      assessedAt: new Date().toISOString(),
      churnRisk: {
        total: churnResult.totalSubscriptions,
        atRisk: churnResult.atRiskCount,
        highRisk: churnResult.highRiskCount,
      },
      renewalLikelihood: {
        total: renewalResult.totalSubscriptions,
        likelyToRenew: renewalResult.likelyToRenew,
        atRisk: renewalResult.atRiskOfNonRenewal,
      },
      revenueAnomalies: {
        count: anomalyResult.anomalyCount,
        totalAmount: anomalyResult.totalAnomalyAmount,
      },
      stockoutRisks: {
        total: stockoutResult.totalMaterials,
        atRisk: stockoutResult.atRiskCount,
        critical: stockoutResult.criticalCount,
      },
      slaBreachRisks: {
        total: slaResult.totalTickets,
        atRisk: slaResult.atRiskCount,
        highRisk: slaResult.highRiskCount,
      },
    };
  }
}
