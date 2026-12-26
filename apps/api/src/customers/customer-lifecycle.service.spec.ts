import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerLifecycleService } from './customer-lifecycle.service.js';

describe('CustomerLifecycleService', () => {
  let service: CustomerLifecycleService;
  let prisma: {
    customerLifecycle: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
    customerActivity: {
      create: ReturnType<typeof vi.fn>;
    };
  };
  let access: {
    requireMembership: ReturnType<typeof vi.fn>;
  };
  let audit: {
    logLifecycleChange: ReturnType<typeof vi.fn>;
  };
  let mdmCustomer: {
    create: ReturnType<typeof vi.fn>;
  };
  let onboarding: {
    create: ReturnType<typeof vi.fn>;
  };
  let healthScore: {
    calculate: ReturnType<typeof vi.fn>;
  };
  let subscription: {
    getSubscription: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      customerLifecycle: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      customerActivity: {
        create: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    audit = {
      logLifecycleChange: vi.fn().mockResolvedValue(undefined),
    };
    mdmCustomer = {
      create: vi.fn().mockResolvedValue({ id: 'c1' }),
    };
    onboarding = {
      create: vi.fn().mockResolvedValue({ id: 'o1' }),
    };
    healthScore = {
      calculate: vi.fn().mockResolvedValue({ id: 'h1' }),
    };
    subscription = {
      getSubscription: vi.fn().mockResolvedValue(null),
    };
    service = new CustomerLifecycleService(
      prisma as never,
      access as never,
      audit as never,
      mdmCustomer as never,
      onboarding as never,
      healthScore as never,
      subscription as never,
    );
  });

  it('lists lifecycles for an organization', async () => {
    prisma.customerLifecycle.findMany.mockResolvedValue([{ id: 'l1' }]);
    const result = await service.list('org_1', 'user_1');
    expect(result).toEqual([{ id: 'l1' }]);
    expect(prisma.customerLifecycle.findMany).toHaveBeenCalledWith({
      where: { organizationId: 'org_1' },
      orderBy: { updatedAt: 'desc' },
    });
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('creates a lifecycle with initial stage activity', async () => {
    prisma.customerLifecycle.create.mockResolvedValue({
      id: 'l1',
      stage: 'LEAD',
      organizationId: 'org_1',
    });
    const result = await service.create('org_1', { stage: 'LEAD' }, 'user_1');
    expect(prisma.customerLifecycle.create).toHaveBeenCalledWith({
      data: { stage: 'LEAD', organizationId: 'org_1', createdBy: 'user_1' },
    });
    expect(prisma.customerActivity.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        customerLifecycleId: 'l1',
        activityType: 'stage_change',
      }),
    });
    expect(result).toEqual({ id: 'l1', stage: 'LEAD', organizationId: 'org_1' });
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
    expect(audit.logLifecycleChange).toHaveBeenCalledWith(
      'user_1',
      'l1',
      'CUSTOMER_LIFECYCLE_CREATED',
      undefined,
      { stage: 'LEAD', organizationId: 'org_1' },
    );
  });

  it('advances stage to next ordered stage', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      stage: 'LEAD',
      organizationId: 'org_1',
    });
    prisma.customerLifecycle.update.mockResolvedValue({
      id: 'l1',
      stage: 'PROSPECT',
      organizationId: 'org_1',
    });
    const result = await service.advanceStage('l1', 'org_1', 'user_1');
    expect(result.stage).toBe('PROSPECT');
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
    expect(audit.logLifecycleChange).toHaveBeenCalledWith(
      'user_1',
      'l1',
      'CUSTOMER_LIFECYCLE_ADVANCED',
      { stage: 'LEAD' },
      { stage: 'PROSPECT' },
    );
  });

  it('throws when lifecycle not found', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue(null);
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });
    await expect(service.get('l1', 'org_1', 'user_1')).rejects.toThrow('not found.');
  });

  it('throws on tenant isolation violation', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      stage: 'LEAD',
      organizationId: 'org_2',
    });
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });
    await expect(service.get('l1', 'org_1', 'user_1')).rejects.toThrow('Tenant isolation violation.');
  });
});
