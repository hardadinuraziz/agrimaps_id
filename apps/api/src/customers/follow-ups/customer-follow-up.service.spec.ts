import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerFollowUpService } from './customer-follow-up.service.js';

describe('CustomerFollowUpService', () => {
  let service: CustomerFollowUpService;
  let prisma: {
    customerLifecycle: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    customerFollowUp: {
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
    logCustomerFollowUp: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      customerLifecycle: {
        findUnique: vi.fn(),
      },
      customerFollowUp: {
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
      logCustomerFollowUp: vi.fn(),
    };
    service = new CustomerFollowUpService(prisma as never, access as never, audit as never);
  });

  it('lists follow-ups for a lifecycle ordered by due date', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_1',
    });
    prisma.customerFollowUp.findMany.mockResolvedValue([{ id: 'f1' }]);
    const result = await service.list('l1', 'org_1', 'user_1');
    expect(result).toEqual([{ id: 'f1' }]);
    expect(prisma.customerFollowUp.findMany).toHaveBeenCalledWith({
      where: { customerLifecycleId: 'l1' },
      orderBy: { dueDate: 'asc' },
    });
  });

  it('creates a follow-up', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_1',
    });
    prisma.customerFollowUp.create.mockResolvedValue({
      id: 'f1',
      subject: 'Call customer',
      customerLifecycleId: 'l1',
    });
    const result = await service.create('l1', 'org_1', { subject: 'Call customer' }, 'user_1');
    expect(result.subject).toBe('Call customer');
    expect(prisma.customerFollowUp.create).toHaveBeenCalledWith({
      data: { subject: 'Call customer', customerLifecycleId: 'l1', organizationId: 'org_1', createdBy: 'user_1' },
    });
  });
});
