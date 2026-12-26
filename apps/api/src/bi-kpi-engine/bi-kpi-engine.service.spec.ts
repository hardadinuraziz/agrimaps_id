import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BiKpiEngineService } from './bi-kpi-engine.service.js';

describe('BiKpiEngineService', () => {
  let service: BiKpiEngineService;
  let prisma: any;
  let access: any;
  let audit: any;

  beforeEach(() => {
    prisma = {
      analyticsRefreshJob: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        count: vi.fn(),
      },
      analyticsMetricDefinition: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        count: vi.fn(),
      },
      analyticsSnapshot: {
        create: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
      },
      analyticsDataQualityCheck: {
        create: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
      },
      supportTicket: { count: vi.fn() },
      customerLifecycle: { count: vi.fn() },
      subscription: { count: vi.fn(), aggregate: vi.fn() },
      invoice: { count: vi.fn(), aggregate: vi.fn() },
      payment: { count: vi.fn(), aggregate: vi.fn() },
      supportAIAnalysis: { count: vi.fn() },
      customerSuccessPlan: { count: vi.fn() },
      customerSuccessTask: { count: vi.fn() },
      integration: { count: vi.fn() },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    audit = {
      log: vi.fn(),
    };
    service = new BiKpiEngineService(prisma as never, access as never, audit as never);
  });

  it('creates a refresh job', async () => {
    prisma.analyticsRefreshJob.create.mockResolvedValue({
      id: 'j1',
      organizationId: 'org_1',
      jobType: 'FULL_SYNC',
      status: 'PENDING',
    });

    const result = await service.createRefreshJob(
      'org_1',
      'user_1',
      { jobType: 'FULL_SYNC', sourceModule: 'test' },
    );

    expect(result.id).toBe('j1');
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
    expect(audit.log).toHaveBeenCalled();
  });

  it('lists refresh jobs with filters', async () => {
    prisma.analyticsRefreshJob.findMany.mockResolvedValue([]);
    prisma.analyticsRefreshJob.count.mockResolvedValue(0);

    const result = await service.listRefreshJobs(
      'org_1',
      'user_1',
      { jobType: 'FULL_SYNC', status: 'PENDING', take: 10, skip: 0 },
    );

    expect(result.items).toHaveLength(0);
    expect(result.total).toBe(0);
  });

  it('creates a metric definition', async () => {
    prisma.analyticsMetricDefinition.create.mockResolvedValue({
      id: 'm1',
      organizationId: 'org_1',
      key: 'mrr',
      name: 'Monthly Recurring Revenue',
    });

    const result = await service.createMetricDefinition(
      'org_1',
      'user_1',
      {
        key: 'mrr',
        name: 'Monthly Recurring Revenue',
        formula: 'SUM(amount)',
        aggregation: 'SUM',
        unit: 'CURRENCY',
        sourceEntity: 'Subscription',
        category: 'revenue',
      },
    );

    expect(result.id).toBe('m1');
    expect(audit.log).toHaveBeenCalled();
  });

  it('computes a KPI', async () => {
    prisma.analyticsMetricDefinition.findUnique.mockResolvedValue({
      id: 'm1',
      organizationId: 'org_1',
      key: 'ticket_count',
      name: 'Ticket Count',
      aggregation: 'COUNT',
      sourceEntity: 'SupportTicket',
      category: 'support',
      currency: 'IDR',
    });
    prisma.analyticsRefreshJob.create.mockResolvedValue({
      id: 'j1',
      organizationId: 'org_1',
    });
    prisma.supportTicket.count.mockResolvedValue(42);
    prisma.analyticsSnapshot.create.mockResolvedValue({
      id: 's1',
      organizationId: 'org_1',
      metricKey: 'ticket_count',
      value: 42,
    });
    prisma.analyticsRefreshJob.update.mockResolvedValue({});

    const result = await service.computeKpi(
      'org_1',
      'user_1',
      { metricDefinitionId: 'm1', granularity: 'DAILY' },
    );

    expect(result.snapshot.id).toBe('s1');
    expect(result.jobId).toBe('j1');
    expect(result.recordsProcessed).toBe(42);
  });

  it('throws when metric definition not found', async () => {
    prisma.analyticsMetricDefinition.findUnique.mockResolvedValue(null);

    await expect(
      service.computeKpi('org_1', 'user_1', { metricDefinitionId: 'missing' }),
    ).rejects.toThrow('not found.');
  });

  it('creates a data quality check', async () => {
    prisma.analyticsDataQualityCheck.create.mockResolvedValue({
      id: 'dq1',
      organizationId: 'org_1',
      checkName: 'null_check',
      status: 'PASS',
    });

    const result = await service.createDataQualityCheck(
      'org_1',
      'user_1',
      {
        checkName: 'null_check',
        entityType: 'SupportTicket',
        checkType: 'NULL_CHECK',
        status: 'PASS',
        recordCount: 100,
        issueCount: 0,
      },
    );

    expect(result.id).toBe('dq1');
    expect(audit.log).toHaveBeenCalled();
  });

  it('lists data quality checks', async () => {
    prisma.analyticsDataQualityCheck.findMany.mockResolvedValue([]);
    prisma.analyticsDataQualityCheck.count.mockResolvedValue(0);

    const result = await service.listDataQualityChecks(
      'org_1',
      'user_1',
      { entityType: 'SupportTicket', take: 10, skip: 0 },
    );

    expect(result.items).toHaveLength(0);
    expect(result.total).toBe(0);
  });
});
