import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';

export interface AgriculturalFinanceContext {
  userId: string;
  organizationId: string;
}

export interface CostBreakdown {
  totalCost: number;
  costPerHectare: number | null;
  costPerKg: number | null;
  costPerCropCycle: number | null;
}

export interface ProfitabilityResult {
  scope: 'FARM' | 'FIELD' | 'CROP_CYCLE';
  id: string;
  name: string;
  organizationId: string;
  currency: string;
  from: string | null;
  to: string | null;
  totalCost: number;
  costBreakdown: CostBreakdown;
  harvestQuantity: number | null;
  revenue: number | null;
  grossMargin: number | null;
  netMargin: number | null;
  breakEvenYieldKg: number | null;
  note: string;
}

/**
 * AgriculturalFinanceService connects finance with farm/field/crop-cycle
 * operations. All monetary figures come from the Expense table (scoped by
 * financeEntityId) so agricultural cost data lives in the same ledger as the
 * rest of accounting — no second independent ledger is created.
 *
 * Harvest price is not stored in the schema, so gross/net margin and
 * break-even yield are only computed when an optional pricePerUnit is
 * supplied by the caller.
 */
@Injectable()
export class AgriculturalFinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  private async assertOrgAccess(ctx: AgriculturalFinanceContext) {
    await this.organizationAccess.requireMembership(
      ctx.organizationId,
      ctx.userId,
    );
  }

  private validateRange(from: Date, to: Date) {
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      throw new BadRequestException('Invalid date range.');
    }
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("'from' must be before 'to'.");
    }
  }

  private async sumExpenses(
    financeEntityId: string,
    from?: Date,
    to?: Date,
  ): Promise<number> {
    const expenses = await this.prisma.expense.findMany({
      where: {
        financeEntityId,
        ...(from ? { expenseDate: { gte: from } } : {}),
        ...(to ? { expenseDate: { lte: to } } : {}),
        status: { in: ['APPROVED', 'PAID'] },
      },
    }) as Array<{ amount: unknown }>;
    return expenses.reduce((s, e) => s + Number(e.amount), 0);
  }

  // ---- Farm --------------------------------------------------------------

  async getFarmProfitability(
    ctx: AgriculturalFinanceContext,
    farmId: string,
    from?: Date,
    to?: Date,
    pricePerUnit?: number,
  ) {
    if (from || to) this.validateRange(from ?? new Date(0), to ?? new Date());

    const farm = await this.prisma.farm.findUnique({ where: { id: farmId } });
    if (!farm) throw new NotFoundException('Farm not found.');
    await this.assertOrgAccess({ ...ctx, organizationId: farm.organizationId });

    const totalCost = await this.sumExpenses(farm.financeEntityId, from, to);
    const areaHectares = Number(farm.areaHectares ?? 0);
    const costPerHectare = areaHectares > 0 ? totalCost / areaHectares : null;

    const harvests = await this.prisma.harvest.findMany({
      where: {
        farmId,
        ...(from ? { harvestDate: { gte: from } } : {}),
        ...(to ? { harvestDate: { lte: to } } : {}),
      },
    }) as Array<{ acceptedQuantity: unknown; harvestQuantity: unknown }>;
    const harvestQuantity = harvests.reduce(
      (s, h) => s + Number(h.acceptedQuantity ?? h.harvestQuantity),
      0,
    );
    const costPerKg = harvestQuantity > 0 ? totalCost / harvestQuantity : null;

    let revenue = null;
    let grossMargin = null;
    let netMargin = null;
    let breakEvenYieldKg = null;
    if (pricePerUnit && pricePerUnit > 0) {
      revenue = harvestQuantity * pricePerUnit;
      grossMargin = revenue - totalCost;
      netMargin = grossMargin;
      breakEvenYieldKg = pricePerUnit > 0 ? totalCost / pricePerUnit : null;
    }

    return {
      scope: 'FARM',
      id: farm.id,
      name: farm.name,
      organizationId: farm.organizationId,
      currency: 'IDR',
      from: from ? from.toISOString() : null,
      to: to ? to.toISOString() : null,
      totalCost,
      costBreakdown: {
        totalCost,
        costPerHectare,
        costPerKg,
        costPerCropCycle: null,
      },
      harvestQuantity: harvestQuantity > 0 ? harvestQuantity : null,
      revenue,
      grossMargin,
      netMargin,
      breakEvenYieldKg,
      note:
        'Harvest price is not stored in the schema; supply pricePerUnit to compute revenue and margins.',
    };
  }

  // ---- Field -------------------------------------------------------------

  async getFieldProfitability(
    ctx: AgriculturalFinanceContext,
    fieldId: string,
    from?: Date,
    to?: Date,
    pricePerUnit?: number,
  ) {
    if (from || to) this.validateRange(from ?? new Date(0), to ?? new Date());

    const field = await this.prisma.field.findUnique({
      where: { id: fieldId },
      include: { farm: true },
    });
    if (!field) throw new NotFoundException('Field not found.');
    await this.assertOrgAccess({
      ...ctx,
      organizationId: field.farm.organizationId,
    });

    const totalCost = await this.sumExpenses(field.financeEntityId, from, to);
    const areaHectares = Number(field.areaHectares ?? 0);
    const costPerHectare = areaHectares > 0 ? totalCost / areaHectares : null;

    const harvests = await this.prisma.harvest.findMany({
      where: {
        fieldId,
        ...(from ? { harvestDate: { gte: from } } : {}),
        ...(to ? { harvestDate: { lte: to } } : {}),
      },
    }) as Array<{ acceptedQuantity: unknown; harvestQuantity: unknown }>;
    const harvestQuantity = harvests.reduce(
      (s, h) => s + Number(h.acceptedQuantity ?? h.harvestQuantity),
      0,
    );
    const costPerKg = harvestQuantity > 0 ? totalCost / harvestQuantity : null;

    let revenue = null;
    let grossMargin = null;
    let netMargin = null;
    let breakEvenYieldKg = null;
    if (pricePerUnit && pricePerUnit > 0) {
      revenue = harvestQuantity * pricePerUnit;
      grossMargin = revenue - totalCost;
      netMargin = grossMargin;
      breakEvenYieldKg = totalCost / pricePerUnit;
    }

    return {
      scope: 'FIELD',
      id: field.id,
      name: field.name,
      organizationId: field.farm.organizationId,
      currency: 'IDR',
      from: from ? from.toISOString() : null,
      to: to ? to.toISOString() : null,
      totalCost,
      costBreakdown: {
        totalCost,
        costPerHectare,
        costPerKg,
        costPerCropCycle: null,
      },
      harvestQuantity: harvestQuantity > 0 ? harvestQuantity : null,
      revenue,
      grossMargin,
      netMargin,
      breakEvenYieldKg,
      note:
        'Harvest price is not stored in the schema; supply pricePerUnit to compute revenue and margins.',
    };
  }

  // ---- Crop cycle --------------------------------------------------------

  async getCropCycleProfitability(
    ctx: AgriculturalFinanceContext,
    cropCycleId: string,
    from?: Date,
    to?: Date,
    pricePerUnit?: number,
  ) {
    if (from || to) this.validateRange(from ?? new Date(0), to ?? new Date());

    const cropCycle = await this.prisma.cropCycle.findUnique({
      where: { id: cropCycleId },
      include: { field: { include: { farm: true } } },
    });
    if (!cropCycle) throw new NotFoundException('Crop cycle not found.');
    await this.assertOrgAccess({
      ...ctx,
      organizationId: cropCycle.field.farm.organizationId,
    });

    const totalCost = await this.sumExpenses(
      cropCycle.field.financeEntityId,
      from,
      to,
    );
    const areaHectares = Number(cropCycle.areaHectares ?? 0);
    const costPerHectare = areaHectares > 0 ? totalCost / areaHectares : null;

    const harvests = await this.prisma.harvest.findMany({
      where: {
        cropCycleId,
        ...(from ? { harvestDate: { gte: from } } : {}),
        ...(to ? { harvestDate: { lte: to } } : {}),
      },
    }) as Array<{ acceptedQuantity: unknown; harvestQuantity: unknown }>;
    const harvestQuantity = harvests.reduce(
      (s, h) => s + Number(h.acceptedQuantity ?? h.harvestQuantity),
      0,
    );
    const costPerKg = harvestQuantity > 0 ? totalCost / harvestQuantity : null;
    const costPerCropCycle = totalCost;

    let revenue = null;
    let grossMargin = null;
    let netMargin = null;
    let breakEvenYieldKg = null;
    if (pricePerUnit && pricePerUnit > 0) {
      revenue = harvestQuantity * pricePerUnit;
      grossMargin = revenue - totalCost;
      netMargin = grossMargin;
      breakEvenYieldKg = totalCost / pricePerUnit;
    }

    return {
      scope: 'CROP_CYCLE',
      id: cropCycle.id,
      name: cropCycle.name,
      organizationId: cropCycle.field.farm.organizationId,
      currency: 'IDR',
      from: from ? from.toISOString() : null,
      to: to ? to.toISOString() : null,
      totalCost,
      costBreakdown: {
        totalCost,
        costPerHectare,
        costPerKg,
        costPerCropCycle,
      },
      harvestQuantity: harvestQuantity > 0 ? harvestQuantity : null,
      revenue,
      grossMargin,
      netMargin,
      breakEvenYieldKg,
      note:
        'Harvest price is not stored in the schema; supply pricePerUnit to compute revenue and margins.',
    };
  }

  // ---- Budget variance ---------------------------------------------------

  async getBudgetVariance(
    ctx: AgriculturalFinanceContext,
    financeEntityId: string,
    budgetedAmount: number,
    from?: Date,
    to?: Date,
  ) {
    await this.assertOrgAccess(ctx);
    if (from || to) this.validateRange(from ?? new Date(0), to ?? new Date());

    const actualCost = await this.sumExpenses(financeEntityId, from, to);
    const variance = budgetedAmount - actualCost;
    const variancePercent =
      budgetedAmount > 0 ? (variance / budgetedAmount) * 100 : null;

    return {
      financeEntityId,
      currency: 'IDR',
      from: from ? from.toISOString() : null,
      to: to ? to.toISOString() : null,
      budgetedAmount,
      actualCost,
      variance,
      variancePercent,
      overBudget: variance < 0,
    };
  }
}