import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerSuccessOpsService } from './customer-success-ops.service.js';

describe('CustomerSuccessOpsService', () => {
  let service: CustomerSuccessOpsService;
  let prisma: any;
  let access: any;
  let audit: any;

  beforeEach(() => {
    prisma = {
      customerLifecycle: { findUnique: vi.fn() },
      customerSuccessPlan: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      customerSuccessMilestone: {
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        deleteMany: vi.fn(),
      },
      customerSuccessTask: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        count: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    audit = {
      log: vi.fn(),
    };
    service = new CustomerSuccessOpsService(prisma as never, access as never, audit as never);
  });

  it('creates a success plan', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_1',
    });
    prisma.customerSuccessPlan.create.mockResolvedValue({
      id: 'p1',
      organizationId: 'org_1',
      customerLifecycleId: 'l1',
      title: 'Onboarding Plan',
      status: 'DRAFT',
      createdBy: 'user_1',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.createPlan(
      'org_1',
      'user_1',
      {
        customerLifecycleId: 'l1',
        title: 'Onboarding Plan',
        startDate: new Date().toISOString(),
      },
    );

    expect(result.id).toBe('p1');
    expect(prisma.customerSuccessPlan.create).toHaveBeenCalledWith({
      data: {
        organizationId: 'org_1',
        customerLifecycleId: 'l1',
        title: 'Onboarding Plan',
        description: null,
        startDate: expect.any(Date),
        targetDate: null,
        createdBy: 'user_1',
      },
    });
  });

  it('lists plans', async () => {
    prisma.customerSuccessPlan.findMany.mockResolvedValue([
      { id: 'p1', organizationId: 'org_1', customerLifecycleId: 'l1', title: 'Plan 1', status: 'ACTIVE', startDate: new Date(), targetDate: null, completedAt: null, createdBy: 'u1', createdAt: new Date(), updatedAt: new Date(), _count: { milestones: 2, tasks: 3 } },
    ]);

    const result = await service.listPlans('org_1', 'user_1');

    expect(result).toHaveLength(1);
    expect(result[0].milestoneCount).toBe(2);
    expect(result[0].taskCount).toBe(3);
  });

  it('throws on tenant isolation violation', async () => {
    prisma.customerSuccessPlan.findUnique.mockResolvedValue({
      id: 'p1',
      organizationId: 'org_2',
    });

    await expect(
      service.getPlan('p1', 'org_1', 'user_1'),
    ).rejects.toThrow('Tenant isolation violation.');
  });

  it('creates a task', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_1',
    });
    prisma.customerSuccessTask.create.mockResolvedValue({
      id: 't1',
      organizationId: 'org_1',
      title: 'Follow up call',
      status: 'PENDING',
      priority: 'MEDIUM',
      createdBy: 'user_1',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.createTask(
      'org_1',
      'user_1',
      {
        title: 'Follow up call',
        customerLifecycleId: 'l1',
        priority: 'MEDIUM',
      },
    );

    expect(result.id).toBe('t1');
  });

  it('gets overdue tasks', async () => {
    const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    prisma.customerSuccessTask.findMany.mockResolvedValue([
      { id: 't1', organizationId: 'org_1', title: 'Overdue task', dueDate: pastDate, priority: 'HIGH', status: 'PENDING', assigneeId: 'u1', customerLifecycleId: 'l1' },
    ]);

    const result = await service.getOverdueTasks('org_1', 'user_1');

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Overdue task');
  });

  it('lists tasks with filters', async () => {
    prisma.customerSuccessTask.findMany.mockResolvedValue([]);
    prisma.customerSuccessTask.count.mockResolvedValue(0);

    const result = await service.listTasks(
      'org_1',
      'user_1',
      { status: 'PENDING', priority: 'HIGH', take: 10, skip: 0 },
    );

    expect(result.items).toHaveLength(0);
    expect(result.total).toBe(0);
  });
});
