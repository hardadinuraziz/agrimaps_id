import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';
import {
  CreateRefreshJobDto,
  UpdateRefreshJobDto,
  RefreshJobQueryDto,
  CreateMetricDefinitionDto,
  UpdateMetricDefinitionDto,
  MetricDefinitionQueryDto,
  CreateDataQualityCheckDto,
  DataQualityCheckQueryDto,
  ComputeKpiDto,
  AnalyticsSnapshotQueryDto,
} from './bi-kpi.dto.js';

@Injectable()
export class BiKpiEngineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) { }

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  // ============ Refresh Jobs ============

  async createRefreshJob(
    organizationId: string,
    userId: string,
    dto: CreateRefreshJobDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const job = await this.prisma.analyticsRefreshJob.create({
      data: {
        organizationId,
        jobType: dto.jobType,
        status: 'PENDING',
        sourceModule: dto.sourceModule ?? null,
      },
    });

    await this.audit.log(
      userId,
      'ANALYTICS_REFRESH_JOB_CREATED',
      'AnalyticsRefreshJob' as any,
      job.id,
      undefined,
      { jobType: dto.jobType, sourceModule: dto.sourceModule },
    );

    return job;
  }

  async listRefreshJobs(
    organizationId: string,
    userId: string,
    dto: RefreshJobQueryDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const take = dto.take ?? 20;
    const skip = dto.skip ?? 0;

    const where: Record<string, any> = { organizationId };
    if (dto.jobType) where.jobType = dto.jobType;
    if (dto.status) where.status = dto.status;

    const [jobs, total] = await Promise.all([
      this.prisma.analyticsRefreshJob.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.analyticsRefreshJob.count({ where }),
    ]);

    return {
      items: jobs.map((j: (typeof jobs)[number]) => ({
        id: j.id,
        organizationId: j.organizationId,
        jobType: j.jobType,
        status: j.status,
        startedAt: j.startedAt?.toISOString() ?? null,
        completedAt: j.completedAt?.toISOString() ?? null,
        recordsProcessed: j.recordsProcessed,
        recordsInserted: j.recordsInserted,
        recordsUpdated: j.recordsUpdated,
        errorCount: j.errorCount,
        errorMessage: j.errorMessage,
        errorDetails: j.errorDetails as Record<string, unknown>,
        sourceModule: j.sourceModule,
        createdAt: j.createdAt.toISOString(),
        updatedAt: j.updatedAt.toISOString(),
      })),
      total,
      take,
      skip,
    };
  }

  async getRefreshJob(
    id: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const job = await this.prisma.analyticsRefreshJob.findUnique({
      where: { id },
    });
    if (!job) {
      throw new NotFoundException('Refresh job not found.');
    }
    if (job.organizationId !== organizationId) {
      throw new Error('Tenant isolation violation.');
    }

    return job;
  }

  async updateRefreshJob(
    id: string,
    organizationId: string,
    userId: string,
    dto: UpdateRefreshJobDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.analyticsRefreshJob.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Refresh job not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new Error('Tenant isolation violation.');
    }

    const data: Record<string, any> = {};
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.startedAt !== undefined) data.startedAt = dto.startedAt ? new Date(dto.startedAt) : null;
    if (dto.completedAt !== undefined) data.completedAt = dto.completedAt ? new Date(dto.completedAt) : null;
    if (dto.recordsProcessed !== undefined) data.recordsProcessed = dto.recordsProcessed;
    if (dto.recordsInserted !== undefined) data.recordsInserted = dto.recordsInserted;
    if (dto.recordsUpdated !== undefined) data.recordsUpdated = dto.recordsUpdated;
    if (dto.errorCount !== undefined) data.errorCount = dto.errorCount;
    if (dto.errorMessage !== undefined) data.errorMessage = dto.errorMessage ?? null;
    if (dto.errorDetails !== undefined) data.errorDetails = dto.errorDetails ?? {};

    const job = await this.prisma.analyticsRefreshJob.update({
      where: { id },
      data,
    });

    await this.audit.log(
      userId,
      'ANALYTICS_REFRESH_JOB_UPDATED',
      'AnalyticsRefreshJob' as any,
      id,
      { status: existing.status },
      { status: dto.status },
    );

    return job;
  }

  // ============ Metric Definitions ============

  async createMetricDefinition(
    organizationId: string,
    userId: string,
    dto: CreateMetricDefinitionDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const metric = await this.prisma.analyticsMetricDefinition.create({
      data: {
        organizationId,
        key: dto.key,
        name: dto.name,
        description: dto.description ?? null,
        formula: dto.formula,
        aggregation: dto.aggregation,
        unit: dto.unit,
        currency: dto.currency ?? 'IDR',
        sourceEntity: dto.sourceEntity,
        sourceField: dto.sourceField ?? null,
        filters: dto.filters ?? {},
        category: dto.category,
        isActive: dto.isActive ?? true,
        createdBy: userId,
      },
    });

    await this.audit.log(
      userId,
      'ANALYTICS_METRIC_DEFINITION_CREATED',
      'AnalyticsMetricDefinition' as any,
      metric.id,
      undefined,
      { key: dto.key, category: dto.category },
    );

    return metric;
  }

  async listMetricDefinitions(
    organizationId: string,
    userId: string,
    dto: MetricDefinitionQueryDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const take = dto.take ?? 20;
    const skip = dto.skip ?? 0;

    const where: Record<string, any> = { organizationId };
    if (dto.category) where.category = dto.category;
    if (dto.isActive !== undefined) where.isActive = dto.isActive;

    const [metrics, total] = await Promise.all([
      this.prisma.analyticsMetricDefinition.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.analyticsMetricDefinition.count({ where }),
    ]);

    return {
      items: metrics,
      total,
      take,
      skip,
    };
  }

  async getMetricDefinition(
    id: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const metric = await this.prisma.analyticsMetricDefinition.findUnique({
      where: { id },
    });
    if (!metric) {
      throw new NotFoundException('Metric definition not found.');
    }
    if (metric.organizationId !== organizationId) {
      throw new Error('Tenant isolation violation.');
    }

    return metric;
  }

  async updateMetricDefinition(
    id: string,
    organizationId: string,
    userId: string,
    dto: UpdateMetricDefinitionDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.analyticsMetricDefinition.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Metric definition not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new Error('Tenant isolation violation.');
    }

    const data: Record<string, any> = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description ?? null;
    if (dto.formula !== undefined) data.formula = dto.formula;
    if (dto.aggregation !== undefined) data.aggregation = dto.aggregation;
    if (dto.unit !== undefined) data.unit = dto.unit;
    if (dto.currency !== undefined) data.currency = dto.currency;
    if (dto.sourceEntity !== undefined) data.sourceEntity = dto.sourceEntity;
    if (dto.sourceField !== undefined) data.sourceField = dto.sourceField ?? null;
    if (dto.filters !== undefined) data.filters = dto.filters;
    if (dto.category !== undefined) data.category = dto.category;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    const metric = await this.prisma.analyticsMetricDefinition.update({
      where: { id },
      data,
    });

    await this.audit.log(
      userId,
      'ANALYTICS_METRIC_DEFINITION_UPDATED',
      'AnalyticsMetricDefinition' as any,
      id,
      { key: existing.key },
      { key: metric.key ?? existing.key },
    );

    return metric;
  }

  // ============ KPI Computation ============

  async computeKpi(
    organizationId: string,
    userId: string,
    dto: ComputeKpiDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const metric = await this.prisma.analyticsMetricDefinition.findUnique({
      where: { id: dto.metricDefinitionId },
    });
    if (!metric) {
      throw new NotFoundException('Metric definition not found.');
    }
    if (metric.organizationId !== organizationId) {
      throw new Error('Tenant isolation violation.');
    }

    // Create refresh job for this computation
    const job = await this.prisma.analyticsRefreshJob.create({
      data: {
        organizationId,
        jobType: 'KPI_COMPUTE',
        status: 'IN_PROGRESS',
        startedAt: new Date(),
        sourceModule: 'bi-kpi-engine',
      },
    });

    try {
      let value = 0;
      let recordsProcessed = 0;

      // Compute based on aggregation type and source entity
      switch (metric.sourceEntity) {
        case 'SupportTicket':
          value = await this.computeTicketMetric(organizationId, metric, dto);
          recordsProcessed = await this.prisma.supportTicket.count({
            where: { organizationId },
          });
          break;
        case 'CustomerLifecycle':
          value = await this.computeCustomerMetric(organizationId, metric, dto);
          recordsProcessed = await this.prisma.customerLifecycle.count({
            where: { organizationId },
          });
          break;
        case 'Subscription':
          value = await this.computeSubscriptionMetric(organizationId, metric, dto);
          recordsProcessed = await this.prisma.subscription.count({
            where: { organizationId },
          });
          break;
        case 'Invoice':
          value = await this.computeInvoiceMetric(organizationId, metric, dto);
          recordsProcessed = await this.prisma.invoice.count({
            where: { organizationId },
          });
          break;
        case 'Payment':
          value = await this.computePaymentMetric(organizationId, metric, dto);
          recordsProcessed = await this.prisma.payment.count({
            where: { organizationId },
          });
          break;
        case 'SupportAIAnalysis':
          value = await this.computeAiAnalysisMetric(organizationId, metric, dto);
          recordsProcessed = await this.prisma.supportAIAnalysis.count({
            where: { organizationId },
          });
          break;
        case 'CustomerSuccessPlan':
          value = await this.computeSuccessPlanMetric(organizationId, metric, dto);
          recordsProcessed = await this.prisma.customerSuccessPlan.count({
            where: { organizationId },
          });
          break;
        case 'CustomerSuccessTask':
          value = await this.computeSuccessTaskMetric(organizationId, metric, dto);
          recordsProcessed = await this.prisma.customerSuccessTask.count({
            where: { organizationId },
          });
          break;
        case 'Integration':
          value = await this.computeIntegrationMetric(organizationId, metric, dto);
          recordsProcessed = await this.prisma.integration.count({
            where: { organizationId },
          });
          break;
        default:
          value = 0;
      }

      // Store snapshot
      const snapshot = await this.prisma.analyticsSnapshot.create({
        data: {
          organizationId,
          metricKey: metric.key,
          metricName: metric.name,
          category: metric.category,
          granularity: dto.granularity ?? 'DAILY',
          periodStart: dto.periodStart ?? new Date(),
          periodEnd: dto.periodEnd ?? new Date(),
          value,
          currency: metric.currency,
          dataQualityStatus: 'PASS',
          calculatedBy: userId,
          sourceJobId: job.id,
        },
      });

      // Complete the job
      await this.prisma.analyticsRefreshJob.update({
        where: { id: job.id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          recordsProcessed,
          recordsInserted: 1,
        },
      });

      await this.audit.log(
        userId,
        'ANALYTICS_KPI_COMPUTED',
        'AnalyticsSnapshot' as any,
        snapshot.id,
        undefined,
        { metricKey: metric.key, value, granularity: dto.granularity },
      );

      return {
        snapshot,
        jobId: job.id,
        recordsProcessed,
      };
    } catch (error) {
      await this.prisma.analyticsRefreshJob.update({
        where: { id: job.id },
        data: {
          status: 'FAILED',
          completedAt: new Date(),
          errorMessage: error instanceof Error ? error.message : String(error),
        },
      });
      throw error;
    }
  }

  private async computeTicketMetric(
    organizationId: string,
    metric: any,
    dto: ComputeKpiDto,
  ): Promise<number> {
    const where: Record<string, any> = { organizationId };
    if (dto.status) where.status = dto.status;
    if (dto.priority) where.priority = dto.priority;

    switch (metric.aggregation) {
      case 'COUNT':
        return this.prisma.supportTicket.count({ where });
      case 'SUM':
        return 0; // tickets don't have numeric amount by default
      case 'AVG':
        return 0;
      default:
        return this.prisma.supportTicket.count({ where });
    }
  }

  private async computeCustomerMetric(
    organizationId: string,
    metric: any,
    dto: ComputeKpiDto,
  ): Promise<number> {
    const where: Record<string, any> = { organizationId };
    if (dto.stage) where.stage = dto.stage;

    switch (metric.aggregation) {
      case 'COUNT':
        return this.prisma.customerLifecycle.count({ where });
      default:
        return this.prisma.customerLifecycle.count({ where });
    }
  }

  private async computeSubscriptionMetric(
    organizationId: string,
    metric: any,
    dto: ComputeKpiDto,
  ): Promise<number> {
    const where: Record<string, any> = { organizationId };
    if (dto.status) where.status = dto.status;

    switch (metric.aggregation) {
      case 'COUNT':
        return this.prisma.subscription.count({ where });
      case 'SUM':
        return this.prisma.subscription.aggregate({
          where,
          _sum: { amount: true },
        }).then((r: { _sum?: { amount?: number | string | null } }) => Number(r._sum?.amount ?? 0));
      default:
        return this.prisma.subscription.count({ where });
    }
  }

  private async computeInvoiceMetric(
    organizationId: string,
    metric: any,
    dto: ComputeKpiDto,
  ): Promise<number> {
    const where: Record<string, any> = { organizationId };
    if (dto.status) where.status = dto.status;

    switch (metric.aggregation) {
      case 'COUNT':
        return this.prisma.invoice.count({ where });
      case 'SUM':
        return this.prisma.invoice.aggregate({
          where,
          _sum: { amount: true },
        }).then((r: { _sum?: { amount?: number | string | null } }) => Number(r._sum?.amount ?? 0));
      default:
        return this.prisma.invoice.count({ where });
    }
  }

  private async computePaymentMetric(
    organizationId: string,
    metric: any,
    dto: ComputeKpiDto,
  ): Promise<number> {
    const where: Record<string, any> = { organizationId };
    if (dto.status) where.status = dto.status;

    switch (metric.aggregation) {
      case 'COUNT':
        return this.prisma.payment.count({ where });
      case 'SUM':
        return this.prisma.payment.aggregate({
          where,
          _sum: { amount: true },
        }).then((r: { _sum?: { amount?: number | string | null } }) => Number(r._sum?.amount ?? 0));
      default:
        return this.prisma.payment.count({ where });
    }
  }

  private async computeAiAnalysisMetric(
    organizationId: string,
    metric: any,
    dto: ComputeKpiDto,
  ): Promise<number> {
    const where: Record<string, any> = { organizationId };
    if (dto.status) where.status = dto.status;

    switch (metric.aggregation) {
      case 'COUNT':
        return this.prisma.supportAIAnalysis.count({ where });
      default:
        return this.prisma.supportAIAnalysis.count({ where });
    }
  }

  private async computeSuccessPlanMetric(
    organizationId: string,
    metric: any,
    dto: ComputeKpiDto,
  ): Promise<number> {
    const where: Record<string, any> = { organizationId };
    if (dto.status) where.status = dto.status;

    switch (metric.aggregation) {
      case 'COUNT':
        return this.prisma.customerSuccessPlan.count({ where });
      default:
        return this.prisma.customerSuccessPlan.count({ where });
    }
  }

  private async computeSuccessTaskMetric(
    organizationId: string,
    metric: any,
    dto: ComputeKpiDto,
  ): Promise<number> {
    const where: Record<string, any> = { organizationId };
    if (dto.status) where.status = dto.status;
    if (dto.priority) where.priority = dto.priority;

    switch (metric.aggregation) {
      case 'COUNT':
        return this.prisma.customerSuccessTask.count({ where });
      default:
        return this.prisma.customerSuccessTask.count({ where });
    }
  }

  private async computeIntegrationMetric(
    organizationId: string,
    metric: any,
    dto: ComputeKpiDto,
  ): Promise<number> {
    const where: Record<string, any> = { organizationId };
    if (dto.status) where.status = dto.status;

    switch (metric.aggregation) {
      case 'COUNT':
        return this.prisma.integration.count({ where });
      default:
        return this.prisma.integration.count({ where });
    }
  }

  // ============ Snapshots ============

  async listSnapshots(
    organizationId: string,
    userId: string,
    dto: AnalyticsSnapshotQueryDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const take = dto.take ?? 20;
    const skip = dto.skip ?? 0;

    const where: Record<string, any> = { organizationId };
    if (dto.metricKey) where.metricKey = dto.metricKey;
    if (dto.category) where.category = dto.category;
    if (dto.granularity) where.granularity = dto.granularity;

    const [snapshots, total] = await Promise.all([
      this.prisma.analyticsSnapshot.findMany({
        where,
        orderBy: { calculatedAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.analyticsSnapshot.count({ where }),
    ]);

    return {
      items: snapshots,
      total,
      take,
      skip,
    };
  }

  // ============ Data Quality Checks ============

  async createDataQualityCheck(
    organizationId: string,
    userId: string,
    dto: CreateDataQualityCheckDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const check = await this.prisma.analyticsDataQualityCheck.create({
      data: {
        organizationId,
        checkName: dto.checkName,
        entityType: dto.entityType,
        checkType: dto.checkType,
        status: dto.status,
        checkedAt: new Date(),
        recordCount: dto.recordCount,
        issueCount: dto.issueCount,
        details: dto.details ?? {},
      },
    });

    await this.audit.log(
      userId,
      'ANALYTICS_DATA_QUALITY_CHECK_CREATED',
      'AnalyticsDataQualityCheck' as any,
      check.id,
      undefined,
      { checkName: dto.checkName, status: dto.status },
    );

    return check;
  }

  async listDataQualityChecks(
    organizationId: string,
    userId: string,
    dto: DataQualityCheckQueryDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const take = dto.take ?? 20;
    const skip = dto.skip ?? 0;

    const where: Record<string, any> = { organizationId };
    if (dto.entityType) where.entityType = dto.entityType;
    if (dto.checkType) where.checkType = dto.checkType;
    if (dto.status) where.status = dto.status;

    const [checks, total] = await Promise.all([
      this.prisma.analyticsDataQualityCheck.findMany({
        where,
        orderBy: { checkedAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.analyticsDataQualityCheck.count({ where }),
    ]);

    return {
      items: checks,
      total,
      take,
      skip,
    };
  }
}

