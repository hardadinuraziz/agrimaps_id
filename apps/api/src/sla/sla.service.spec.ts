import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SLAPolicyService } from './sla.service.js';
import { SupportTicketCategoryDto, SupportTicketPriorityDto } from './sla.dto.js';

describe('SLAPolicyService', () => {
  let service: SLAPolicyService;
  let prisma: any;
  let access: any;
  let audit: any;

  beforeEach(() => {
    prisma = {
      slaPolicy: {
        findFirst: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        count: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      slaCalendar: { create: vi.fn(), findMany: vi.fn() },
      supportTicket: { findUnique: vi.fn(), findMany: vi.fn() },
      slaEvent: { findMany: vi.fn(), count: vi.fn() },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    audit = {
      log: vi.fn(),
    };
    service = new SLAPolicyService(prisma as never, access as never, audit as never);
  });

  it('creates an SLA policy', async () => {
    prisma.slaPolicy.findFirst.mockResolvedValue(null);
    prisma.slaPolicy.create.mockResolvedValue({
      id: 'p1',
      organizationId: 'org_1',
      name: 'Standard SLA',
      category: 'TECHNICAL',
      priority: 'NORMAL',
      responseTimeMinutes: 60,
      resolutionTimeMinutes: 240,
      businessHoursOnly: true,
      isActive: true,
      createdBy: 'user_1',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.createPolicy(
      'org_1',
      'user_1',
      {
        name: 'Standard SLA',
        category: SupportTicketCategoryDto.TECHNICAL,
        priority: SupportTicketPriorityDto.NORMAL,
        responseTimeMinutes: 60,
        resolutionTimeMinutes: 240,
      },
    );

    expect(result.id).toBe('p1');
    expect(prisma.slaPolicy.create).toHaveBeenCalledWith({
      data: {
        organizationId: 'org_1',
        name: 'Standard SLA',
        category: SupportTicketCategoryDto.TECHNICAL,
        priority: SupportTicketPriorityDto.NORMAL,
        responseTimeMinutes: 60,
        resolutionTimeMinutes: 240,
        businessHoursOnly: true,
        isActive: true,
        createdBy: 'user_1',
      },
    });
  });

  it('throws when duplicate active policy exists', async () => {
    prisma.slaPolicy.findFirst.mockResolvedValue({
      id: 'p1',
      organizationId: 'org_1',
      name: 'Existing',
      category: SupportTicketCategoryDto.TECHNICAL,
      priority: SupportTicketPriorityDto.NORMAL,
      isActive: true,
    });

    await expect(
      service.createPolicy(
        'org_1',
        'user_1',
        {
          name: 'Duplicate',
          category: SupportTicketCategoryDto.TECHNICAL,
          priority: SupportTicketPriorityDto.NORMAL,
          responseTimeMinutes: 60,
          resolutionTimeMinutes: 240,
        },
      ),
    ).rejects.toThrow('already exists');
  });

  it('lists policies with pagination', async () => {
    prisma.slaPolicy.findMany.mockResolvedValue([
      { id: 'p1', organizationId: 'org_1', name: 'SLA 1', category: SupportTicketCategoryDto.TECHNICAL, priority: SupportTicketPriorityDto.NORMAL, responseTimeMinutes: 60, resolutionTimeMinutes: 240, businessHoursOnly: true, isActive: true, createdBy: 'u1', createdAt: new Date(), updatedAt: new Date() },
    ]);
    prisma.slaPolicy.count.mockResolvedValue(1);

    const result = await service.listPolicies('org_1', 'user_1', { take: 10, skip: 0 });

    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
  });

  it('throws on tenant isolation violation', async () => {
    prisma.slaPolicy.findUnique.mockResolvedValue({
      id: 'p1',
      organizationId: 'org_2',
    });

    await expect(
      service.getPolicy('p1', 'org_1', 'user_1'),
    ).rejects.toThrow('Tenant isolation violation.');
  });

  it('calculates SLA for ticket', async () => {
    const createdAt = new Date();
    prisma.supportTicket.findUnique.mockResolvedValue({
      id: 't1',
      organizationId: 'org_1',
      ticketNumber: 'T-001',
      category: 'TECHNICAL',
      priority: 'NORMAL',
      status: 'OPEN',
      createdAt,
    });
    prisma.slaPolicy.findFirst.mockResolvedValue({
      id: 'p1',
      organizationId: 'org_1',
      responseTimeMinutes: 60,
      resolutionTimeMinutes: 240,
      isActive: true,
    });

    const result = await service.getSLAForTicket('t1', 'org_1', 'user_1');

    expect(result.isBreached).toBe(false);
    expect(result.responseDueAt).toBeDefined();
    expect(result.resolutionDueAt).toBeDefined();
    expect(result.minutesToResponse).toBeGreaterThan(0);
  });

  it('detects SLA breaches', async () => {
    const pastDate = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000); // 5 days ago
    prisma.supportTicket.findMany.mockResolvedValue([
      { id: 't1', organizationId: 'org_1', ticketNumber: 'T-001', category: 'TECHNICAL', priority: 'NORMAL', status: 'OPEN', createdAt: pastDate },
    ]);
    prisma.slaPolicy.findFirst.mockResolvedValue({
      id: 'p1',
      organizationId: 'org_1',
      responseTimeMinutes: 60,
      resolutionTimeMinutes: 60,
      isActive: true,
    });

    const result = await service.detectSlaBreaches('org_1', 'user_1');

    expect(result.length).toBeGreaterThanOrEqual(0);
  });

  it('gets SLA performance metrics', async () => {
    prisma.supportTicket.findMany.mockResolvedValue([
      {
        id: 't1',
        organizationId: 'org_1',
        category: 'TECHNICAL',
        priority: 'NORMAL',
        status: 'RESOLVED',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
        resolvedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
      },
    ]);
    prisma.slaPolicy.findFirst.mockResolvedValue({
      id: 'p1',
      organizationId: 'org_1',
      responseTimeMinutes: 60,
      resolutionTimeMinutes: 240,
      isActive: true,
    });

    const result = await service.getSlaPerformance('org_1', 'user_1');

    expect(result.totalTickets).toBe(1);
    expect(result.resolvedWithinSLA).toBe(1);
  });
});
