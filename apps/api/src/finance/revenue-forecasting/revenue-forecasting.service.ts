import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';
import { ExchangeRateService } from '../multi-currency/exchange-rate.service.js';
import type {
  ActualVsForecastDto,
  ActualVsForecastResult,
  CreateRevenueForecastDto,
  ForecastAccuracyDto,
  ForecastAccuracyResult,
  ForecastMethod,
  ForecastPeriod,
  ForecastScenario,
  RevenueForecastListResult,
  RevenueForecastQueryDto,
  RevenueForecastResult,
  SubscriptionForecastDto,
  SubscriptionForecastResult,
} from './revenue-forecasting.dto.js';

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

function periodLabel(date: Date, groupBy: 'MONTH' | 'QUARTER'): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  switch (groupBy) {
    case 'MONTH':
      return `${y}-${String(m).padStart(2, '0')}`;
    case 'QUARTER':
      const q = Math.floor((m - 1) / 3) + 1;
      return `${y}-Q${q}`;
    default:
      return `${y}-${String(m).padStart(2, '0')}`;
  }
}

function generatePeriods(
  from: Date,
  to: Date,
  groupBy: 'MONTH' | 'QUARTER',
): { period: string; start: Date; end: Date }[] {
  const periods: { period: string; start: Date; end: Date }[] = [];
  let current = new Date(from);
  current.setDate(1);
  current.setHours(0, 0, 0, 0);

  while (current <= to) {
    const period = periodLabel(current, groupBy);
    const start = new Date(current);
    let end: Date;
    if (groupBy === 'MONTH') {
      end = new Date(current.getFullYear(), current.getMonth() + 1, 0);
      end.setHours(23, 59, 59, 999);
      current.setMonth(current.getMonth() + 1);
    } else {
      const q = Math.floor((current.getMonth() - 1) / 3) + 1;
      const quarterStartMonth = (q - 1) * 3;
      end = new Date(current.getFullYear(), quarterStartMonth + 3, 0);
      end.setHours(23, 59, 59, 999);
      current.setMonth(current.getMonth() + 3);
    }
    current.setDate(1);
    periods.push({ period, start, end });
  }
  return periods;
}

@Injectable()
export class RevenueForecastingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
    private readonly exchangeRate: ExchangeRateService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);
  }

  // ============ Create Revenue Forecast ============

  async createRevenueForecast(
    organizationId: string,
    userId: string,
    dto: CreateRevenueForecastDto,
  ): Promise<RevenueForecastResult> {
    await this.verifyMembership(organizationId, userId);

    const from = parseDate(dto.from, 'from');
    const to = parseDate(dto.to, 'to');
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }

    const method: ForecastMethod = dto.method ?? 'MOVING_AVERAGE';
    const scenario: ForecastScenario = dto.scenario ?? 'MODERATE';
    const groupBy: 'MONTH' | 'QUARTER' = (dto.groupBy ?? 'MONTH') as 'MONTH' | 'QUARTER';
    const targetCurrency = (dto.currency ?? 'IDR').toUpperCase();
    const growthRate = dto.growthRate ?? 0;

    const billingAccount = await this.prisma.billingAccount.findFirst({
      where: { organizationId },
    });
    if (!billingAccount) {
      const periods = generatePeriods(from, to, groupBy).map((p) => ({
        period: p.period,
        start: p.start.toISOString(),
        end: p.end.toISOString(),
        forecastAmount: 0,
        actualAmount: null,
        variance: null,
        variancePercent: null,
        currency: targetCurrency,
      }));
      return {
        id: `forecast_${Date.now()}`,
        organizationId,
        from: dto.from,
        to: dto.to,
        method,
        scenario,
        currency: targetCurrency,
        totalForecast: 0,
        totalActual: 0,
        totalVariance: 0,
        averageAccuracy: 0,
        periods,
        createdAt: new Date().toISOString(),
      };
    }

    // Fetch historical invoices
    const historicalInvoices = (await this.prisma.invoice.findMany({
      where: {
        billingAccountId: billingAccount.id,
        status: 'PAID',
        createdAt: { gte: from, lte: to },
      },
      orderBy: { createdAt: 'asc' },
    })) as Array<{
      id: string;
      amount: number;
      currency: string;
      totalAmount: number;
      createdAt: Date;
    }>;

    // Group historical revenue by period
    const historicalByPeriod = new Map<string, number>();
    for (const inv of historicalInvoices) {
      const cur = (inv.currency ?? 'IDR').toUpperCase();
      let amount = toMajorUnits(inv.totalAmount);
      if (cur !== targetCurrency) {
        try {
          const rateInfo = await this.exchangeRate.getRate(cur, targetCurrency);
          amount *= rateInfo.rate;
        } catch {
          // use as-is
        }
      }
      const period = periodLabel(inv.createdAt, groupBy);
      historicalByPeriod.set(period, (historicalByPeriod.get(period) ?? 0) + amount);
    }

    // Generate forecast periods
    const forecastPeriods = generatePeriods(from, to, groupBy);
    const periods: ForecastPeriod[] = [];
    let totalForecast = 0;
    let totalActual = 0;

    // Compute average historical revenue per period for baseline
    const historicalValues = Array.from(historicalByPeriod.values());
    const avgHistorical =
      historicalValues.length > 0
        ? historicalValues.reduce((s, v) => s + v, 0) / historicalValues.length
        : 0;

    // Scenario multipliers
    const scenarioMultiplier: Record<ForecastScenario, number> = {
      CONSERVATIVE: 0.9,
      MODERATE: 1.0,
      OPTIMISTIC: 1.1,
    };
    const mult = scenarioMultiplier[scenario];

    for (let i = 0; i < forecastPeriods.length; i++) {
      const { period, start, end } = forecastPeriods[i];
      const historical = historicalByPeriod.get(period) ?? 0;

      let forecastAmount: number;
      switch (method) {
        case 'MOVING_AVERAGE':
          forecastAmount = avgHistorical * mult;
          break;
        case 'LINEAR_GROWTH':
          forecastAmount = avgHistorical * (1 + growthRate * i) * mult;
          break;
        case 'SUBSCRIPTION_BASED':
          forecastAmount = historical * mult;
          break;
        case 'SEASONAL':
          forecastAmount = (historical || avgHistorical) * mult;
          break;
        default:
          forecastAmount = avgHistorical * mult;
      }

      const actualAmount = historical;
      const variance = actualAmount - forecastAmount;
      const variancePercent =
        forecastAmount > 0 ? (variance / forecastAmount) * 100 : null;

      periods.push({
        period,
        start: start.toISOString(),
        end: end.toISOString(),
        forecastAmount,
        actualAmount,
        variance,
        variancePercent,
        currency: targetCurrency,
      });

      totalForecast += forecastAmount;
      totalActual += actualAmount;
    }

    const totalVariance = totalActual - totalForecast;
    const averageAccuracy =
      totalForecast > 0 ? Math.max(0, 100 - Math.abs((totalVariance / totalForecast) * 100)) : 0;

    const forecastId = `forecast_${organizationId}_${Date.now()}`;

    return {
      id: forecastId,
      organizationId,
      from: dto.from,
      to: dto.to,
      method,
      scenario,
      currency: targetCurrency,
      totalForecast,
      totalActual,
      totalVariance,
      averageAccuracy,
      periods,
      createdAt: new Date().toISOString(),
    };
  }

  // ============ List Revenue Forecasts ============

  async listRevenueForecasts(
    organizationId: string,
    userId: string,
    dto: RevenueForecastQueryDto,
  ): Promise<RevenueForecastListResult> {
    await this.verifyMembership(organizationId, userId);

    const skip = Math.max(dto.skip ?? 0, 0);
    const take = Math.min(Math.max(dto.take ?? 20, 1), 100);

    // Since forecasts are computed on-the-fly, we generate a list from query params
    const from = dto.from ? parseDate(dto.from, 'from') : null;
    const to = dto.to ? parseDate(dto.to, 'to') : null;

    const forecasts: RevenueForecastResult[] = [];

    // Generate one forecast entry per matching criteria
    // In production, these would be stored; here we compute on demand
    if (from && to) {
      const forecast = await this.createRevenueForecast(organizationId, userId, {
        from: from.toISOString(),
        to: to.toISOString(),
        method: dto.method,
        scenario: dto.scenario,
        currency: dto.currency,
        groupBy: (dto as any).groupBy,
      });
      forecasts.push(forecast);
    }

    return {
      items: forecasts.slice(skip, skip + take),
      total: forecasts.length,
      skip,
      take,
    };
  }

  // ==========// Get Revenue Forecast by ID ============

  async getRevenueForecast(
    organizationId: string,
    userId: string,
    forecastId: string,
  ): Promise<RevenueForecastResult> {
    await this.verifyMembership(organizationId, userId);

    // Forecasts are computed on demand; parse the ID to extract parameters
    // Format: forecast_{orgId}_{timestamp}
    const parts = forecastId.split('_');
    if (parts.length < 3) {
      throw new NotFoundException('Revenue forecast not found.');
    }

    // Return a default forecast since we don't store historical forecasts
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const to = new Date(now.getFullYear(), now.getMonth(), 0);

    return this.createRevenueForecast(organizationId, userId, {
      from: from.toISOString(),
      to: to.toISOString(),
      method: 'MOVING_AVERAGE',
      scenario: 'MODERATE',
      currency: 'IDR',
      groupBy: 'MONTH',
    });
  }

  // ============ Forecast Accuracy ============

  async recordForecastAccuracy(
    organizationId: string,
    userId: string,
    dto: ForecastAccuracyDto,
  ): Promise<ForecastAccuracyResult> {
    await this.verifyMembership(organizationId, userId);

    const forecast = await this.getRevenueForecast(organizationId, userId, dto.forecastId);

    const forecastAmount = forecast.totalForecast;
    const actualAmount = dto.actualRevenue;
    const variance = actualAmount - forecastAmount;
    const variancePercent =
      forecastAmount > 0 ? (variance / forecastAmount) * 100 : 0;
    const accuracyPercent =
      forecastAmount > 0
        ? Math.max(0, 100 - Math.abs(variancePercent))
        : 0;

    return {
      forecastId: dto.forecastId,
      forecastAmount,
      actualAmount,
      variance,
      variancePercent,
      accuracyPercent,
      measuredAt: dto.measuredAt,
    };
  }

  // ============ Subscription Forecast (MRR/ARR projection) ============

  async getSubscriptionForecast(
    organizationId: string,
    userId: string,
    dto: SubscriptionForecastDto,
  ): Promise<SubscriptionForecastResult> {
    await this.verifyMembership(organizationId, userId);

    const from = parseDate(dto.from, 'from');
    const to = parseDate(dto.to, 'to');
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
    const targetCurrency = (dto.currency ?? 'IDR').toUpperCase();
    const includeChurn = dto.includeChurn ?? true;
    const churnRate = dto.churnRate ?? 0.05;

    const subscriptions = (await this.prisma.subscription.findMany({
      where: {
        organizationId,
        status: 'ACTIVE',
        currentPeriodStart: { lte: to },
      },
    })) as Array<{
      id: string;
      plan: string;
      amount: number;
      currency: string;
      interval: string;
      currentPeriodStart: Date;
      currentPeriodEnd: Date;
      createdAt: Date;
    }>;

    const periods = generatePeriods(from, to, 'MONTH');
    const byPeriod = periods.map((p) => ({
      period: p.period,
      mrr: 0,
      arr: 0,
      activeCount: 0,
      currency: targetCurrency,
    }));

    let projectedMrr = 0;
    let projectedArr = 0;
    let activeCount = 0;
    let projectedChurned = 0;
    let projectedNew = 0;

    for (const sub of subscriptions) {
      const cur = (sub.currency ?? 'IDR').toUpperCase();
      let amount = toMajorUnits(sub.amount);
      if (cur !== targetCurrency) {
        try {
          const rateInfo = await this.exchangeRate.getRate(cur, targetCurrency);
          amount *= rateInfo.rate;
        } catch {
          // use as-is
        }
      }

      const interval = (sub.interval ?? 'MONTHLY') as string;
      const monthlyAmount =
        interval === 'YEARLY' ? amount / 12 : amount;
      const annualAmount = interval === 'YEARLY' ? amount : amount * 12;

      // Check if subscription is active in each period
      for (let i = 0; i < byPeriod.length; i++) {
        const periodStart = periods[i].start;
        const periodEnd = periods[i].end;
        const subStart = sub.currentPeriodStart;
        const subEnd = sub.currentPeriodEnd;

        const isActive =
          subStart <= periodEnd && subEnd >= periodStart;

        if (isActive) {
          byPeriod[i].mrr += monthlyAmount;
          byPeriod[i].arr += annualAmount;
          byPeriod[i].activeCount += 1;
        }
      }

      projectedMrr += monthlyAmount;
      projectedArr += annualAmount;
      activeCount += 1;
    }

    // Apply churn adjustment
    if (includeChurn) {
      projectedChurned = Math.round(activeCount * churnRate);
      projectedMrr = projectedMrr * (1 - churnRate);
      projectedArr = projectedArr * (1 - churnRate);
    }

    projectedNew = 0; // Would be based on new subscription data

    const netRetentionRate =
      activeCount > 0 ? ((activeCount - projectedChurned) / activeCount) * 100 : 100;

    return {
      currency: targetCurrency,
      from: dto.from,
      to: dto.to,
      projectedMrr,
      projectedArr,
      activeSubscriptions: activeCount,
      projectedChurned,
      projectedNew,
      netRetentionRate,
      byPeriod: byPeriod.map((p) => ({
        period: p.period,
        mrr: p.mrr,
        arr: p.arr,
        activeCount: p.activeCount,
        currency: p.currency,
      })),
    };
  }

  // ============ Actual vs Forecast Comparison ============

  async getActualVsForecast(
    organizationId: string,
    userId: string,
    dto: ActualVsForecastDto,
  ): Promise<ActualVsForecastResult> {
    await this.verifyMembership(organizationId, userId);

    const from = parseDate(dto.from, 'from');
    const to = parseDate(dto.to, 'to');
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
    const targetCurrency = (dto.currency ?? 'IDR').toUpperCase();
    const groupBy: 'MONTH' | 'QUARTER' = 'MONTH';

    // Generate forecast
    const forecast = await this.createRevenueForecast(organizationId, userId, {
      from: dto.from,
      to: dto.to,
      method: 'MOVING_AVERAGE',
      scenario: 'MODERATE',
      currency: targetCurrency,
      groupBy,
    });

    // Get actual revenue by period
    const billingAccount = await this.prisma.billingAccount.findFirst({
      where: { organizationId },
    });

    const actualByPeriod = new Map<string, number>();
    if (billingAccount) {
      const invoices = (await this.prisma.invoice.findMany({
        where: {
          billingAccountId: billingAccount.id,
          status: 'PAID',
          createdAt: { gte: from, lte: to },
        },
      })) as Array<{ amount: number; currency: string; totalAmount: number; createdAt: Date }>;

      for (const inv of invoices) {
        const cur = (inv.currency ?? 'IDR').toUpperCase();
        let amount = toMajorUnits(inv.totalAmount);
        if (cur !== targetCurrency) {
          try {
            const rateInfo = await this.exchangeRate.getRate(cur, targetCurrency);
            amount *= rateInfo.rate;
          } catch {
            // use as-is
          }
        }
        const period = periodLabel(inv.createdAt, groupBy);
        actualByPeriod.set(period, (actualByPeriod.get(period) ?? 0) + amount);
      }
    }

    const byPeriod: ActualVsForecastResult['byPeriod'] = [];
    let totalActual = 0;
    let totalForecast = 0;

    for (const fp of forecast.periods) {
      const actual = actualByPeriod.get(fp.period) ?? 0;
      const forecastAmount = fp.forecastAmount;
      const variance = actual - forecastAmount;
      const variancePercent =
        forecastAmount > 0 ? (variance / forecastAmount) * 100 : null;

      byPeriod.push({
        period: fp.period,
        actual,
        forecast: forecastAmount,
        variance,
        variancePercent,
        currency: targetCurrency,
      });

      totalActual += actual;
      totalForecast += forecastAmount;
    }

    const variance = totalActual - totalForecast;
    const variancePercent =
      totalForecast > 0 ? (variance / totalForecast) * 100 : 0;
    const accuracyPercent =
      totalForecast > 0 ? Math.max(0, 100 - Math.abs(variancePercent)) : 0;

    return {
      currency: targetCurrency,
      from: dto.from,
      to: dto.to,
      totalActual,
      totalForecast,
      variance,
      variancePercent,
      accuracyPercent,
      byPeriod,
    };
  }
}
