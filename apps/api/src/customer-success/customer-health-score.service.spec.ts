import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerHealthScoreService } from './customer-health-score.service.js';

describe('CustomerHealthScoreService', () => {
  let service: CustomerHealthScoreService;
  let prisma: {
    customerLifecycle: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    customerHealthScore: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };
  let access: {
    requireMembership: ReturnType<typeof vi.fn>;
  };
  let audit: {
    logCustomerHealthScore: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      customerLifecycle: {
        findUnique: vi.fn(),
      },
      customerHealthScore: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    audit = {
      logCustomerHealthScore: vi.fn(),
    };
    service = new CustomerHealthScoreService(prisma as never, access as never, audit as never);
  });

  it('calculates health score with level', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_1',
    });
    prisma.customerHealthScore.create.mockResolvedValue({
      id: 'h1',
      score: 85,
      level: 'HEALTHY',
      customerLifecycleId: 'l1',
      organizationId: 'org_1',
    });
    const result = await service.calculate('l1', 'org_1', { score: 85 }, 'user_1');
    expect(result.score).toBe(85);
    expect(result.level).toBe('HEALTHY');
    expect(prisma.customerHealthScore.create).toHaveBeenCalledWith({
      data: {
        customerLifecycleId: 'l1',
        organizationId: 'org_1',
        score: 85,
        level: 'HEALTHY',
        factors: {},
        calculatedBy: 'user_1',
      },
    });
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('clamps score between 0 and 100', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_1',
    });
    prisma.customerHealthScore.create.mockResolvedValue({
      id: 'h1',
      score: 100,
      level: 'HEALTHY',
      customerLifecycleId: 'l1',
      organizationId: 'org_1',
    });
    await service.calculate('l1', 'org_1', { score: 150 }, 'user_1');
    expect(prisma.customerHealthScore.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ score: 100 }),
      }),
    );
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('throws when lifecycle not found', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue(null);
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });
    await expect(
      service.calculate('l1', 'org_1', { score: 50 }, 'user_1'),
    ).rejects.toThrow('not found.');
  });
});
