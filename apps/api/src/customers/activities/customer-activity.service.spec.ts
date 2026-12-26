import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerActivityService } from './customer-activity.service.js';

describe('CustomerActivityService', () => {
  let service: CustomerActivityService;
  let prisma: {
    customerLifecycle: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    customerActivity: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };
  let access: {
    requireMembership: ReturnType<typeof vi.fn>;
  };
  let audit: {
    logCustomerActivity: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      customerLifecycle: {
        findUnique: vi.fn(),
      },
      customerActivity: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    audit = {
      logCustomerActivity: vi.fn(),
    };
    service = new CustomerActivityService(prisma as never, access as never, audit as never);
  });

  it('lists activities for a lifecycle', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_1',
    });
    prisma.customerActivity.findMany.mockResolvedValue([{ id: 'a1' }]);
    const result = await service.list('l1', 'org_1', 'user_1');
    expect(result).toEqual([{ id: 'a1' }]);
    expect(prisma.customerActivity.findMany).toHaveBeenCalledWith({
      where: { customerLifecycleId: 'l1' },
      orderBy: { activityDate: 'desc' },
    });
  });

  it('creates an activity', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_1',
    });
    prisma.customerActivity.create.mockResolvedValue({
      id: 'a1',
      activityType: 'call',
      customerLifecycleId: 'l1',
    });
    const result = await service.create('l1', 'org_1', { activityType: 'call' }, 'user_1');
    expect(prisma.customerActivity.create).toHaveBeenCalledWith({
      data: { activityType: 'call', customerLifecycleId: 'l1', organizationId: 'org_1', createdBy: 'user_1' },
    });
    expect(result.activityType).toBe('call');
  });

  it('throws when lifecycle not found', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue(null);
    await expect(service.list('l1', 'org_1', 'user_1')).rejects.toThrow('not found.');
  });
});
