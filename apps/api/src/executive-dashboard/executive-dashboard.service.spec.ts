import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExecutiveDashboardService } from './executive-dashboard.service.js';

describe('ExecutiveDashboardService', () => {
  let service: ExecutiveDashboardService;
  let prisma: any;
  let access: any;

  beforeEach(() => {
    prisma = {
      customerLifecycle: { count: vi.fn() },
      customerIntelligenceSnapshot: {
        count: vi.fn(),
        findMany: vi.fn(),
      },
      customerHealthScore: { findMany: vi.fn() },
      slaEvent: { count: vi.fn(), findMany: vi.fn() },
      supportTicket: { count: vi.fn() },
      supportAIAnalysis: { count: vi.fn() },
      integration: { count: vi.fn() },
      customerSuccessPlan: { count: vi.fn() },
      customerSuccessTask: { count: vi.fn() },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    service = new ExecutiveDashboardService(prisma as never, access as never);
  });

  it('returns dashboard metrics', async () => {
    prisma.customerLifecycle.count.mockResolvedValue(100);
    prisma.customerIntelligenceSnapshot.count.mockResolvedValue(0);
    prisma.customerIntelligenceSnapshot.findMany.mockResolvedValue([]);
    prisma.customerHealthScore.findMany.mockResolvedValue([
      { score: 80 }, { score: 60 }, { score: 90 },
    ]);
    prisma.slaEvent.count.mockResolvedValue(0);
    prisma.slaEvent.findMany.mockResolvedValue([]);
    prisma.supportTicket.count.mockResolvedValue(0);
    prisma.supportAIAnalysis.count.mockResolvedValue(0);
    prisma.integration.count.mockResolvedValue(0);
    prisma.customerSuccessPlan.count.mockResolvedValue(0);
    prisma.customerSuccessTask.count.mockResolvedValue(0);

    const result = await service.getDashboard('org_1', 'user_1');

    expect(result.organizationId).toBe('org_1');
    expect(result.totalCustomers).toBe(100);
    expect(result.averageHealthScore).toBe(77);
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('verifies tenant membership', async () => {
    access.requireMembership.mockRejectedValue(new Error('not found'));

    await expect(
      service.getDashboard('org_1', 'user_1'),
    ).rejects.toThrow();
  });
});
