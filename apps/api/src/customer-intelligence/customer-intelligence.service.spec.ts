import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerIntelligenceService } from './customer-intelligence.service.js';

describe('CustomerIntelligenceService', () => {
  let service: CustomerIntelligenceService;
  let prisma: any;
  let access: any;
  let audit: any;

  beforeEach(() => {
    prisma = {
      customerLifecycle: { findUnique: vi.fn() },
      customerHealthScore: { findMany: vi.fn() },
      customerActivity: { findMany: vi.fn() },
      supportTicket: { findMany: vi.fn() },
      customerOnboarding: { findFirst: vi.fn() },
      subscription: { findFirst: vi.fn() },
      customerIntelligenceSnapshot: { create: vi.fn(), findMany: vi.fn(), count: vi.fn() },
      customerRiskAssessment: { create: vi.fn() },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    audit = {
      log: vi.fn(),
    };
    service = new CustomerIntelligenceService(prisma as never, access as never, audit as never);
  });

  it('calculates churn risk with high score', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_1',
      stage: 'ACTIVE',
      customerHealthScore: [{ score: 30 }],
      customerActivity: [{ activityDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) }],
      supportTicket: [{ priority: 'CRITICAL' }, { priority: 'HIGH' }],
      customerOnboarding: { status: 'COMPLETED' },
    });
    prisma.subscription.findFirst.mockResolvedValue({ status: 'PAST_DUE' });
    prisma.customerIntelligenceSnapshot.create.mockResolvedValue({ id: 's1', score: 90, level: 'CRITICAL', confidence: 85, factors: {}, modelVersion: 'v1', calculatedBy: 'user_1', customerLifecycleId: 'l1', organizationId: 'org_1', calculatedAt: new Date() });
    prisma.customerRiskAssessment.create.mockResolvedValue({ id: 'r1' });

    const result = await service.calculateIntelligence(
      'l1',
      'org_1',
      'user_1',
      { intelligenceType: 'CHURN_RISK' },
    );

    expect(result.snapshot.score).toBeGreaterThanOrEqual(75);
    expect(result.snapshot.level).toBe('CRITICAL');
    expect(prisma.customerIntelligenceSnapshot.create).toHaveBeenCalled();
  });

  it('calculates engagement score', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_1',
      stage: 'ACTIVE',
      customerHealthScore: [{ score: 85 }],
      customerActivity: [{ activityDate: new Date() }, { activityDate: new Date() }],
      supportTicket: [],
      customerOnboarding: { status: 'COMPLETED' },
    });
    prisma.subscription.findFirst.mockResolvedValue({ status: 'ACTIVE' });
    prisma.customerIntelligenceSnapshot.create.mockResolvedValue({ id: 's1', score: 85, level: 'HIGH', confidence: 80, factors: {}, modelVersion: 'v1', calculatedBy: 'user_1', customerLifecycleId: 'l1', organizationId: 'org_1', calculatedAt: new Date() });

    const result = await service.calculateIntelligence(
      'l1',
      'org_1',
      'user_1',
      { intelligenceType: 'ENGAGEMENT_SCORE' },
    );

    expect(result.snapshot.score).toBeGreaterThanOrEqual(50);
    expect(result.snapshot.level).toBe('HIGH');
  });

  it('throws when lifecycle not found', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue(null);
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });

    await expect(
      service.calculateIntelligence('l1', 'org_1', 'user_1', { intelligenceType: 'CHURN_RISK' }),
    ).rejects.toThrow('not found.');
  });

  it('throws on tenant isolation violation', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_2',
    });
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });

    await expect(
      service.calculateIntelligence('l1', 'org_1', 'user_1', { intelligenceType: 'CHURN_RISK' }),
    ).rejects.toThrow('Tenant isolation violation.');
  });

  it('lists at-risk customers', async () => {
    prisma.customerIntelligenceSnapshot.findMany.mockResolvedValue([
      { id: 's1', customerLifecycleId: 'l1', intelligenceType: 'CHURN_RISK', level: 'CRITICAL', score: 90, confidence: 85, factors: {}, modelVersion: 'v1', calculatedAt: new Date(), calculatedBy: 'u1', organizationId: 'org_1' },
    ]);
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });

    const result = await service.getAtRiskCustomers('org_1', 'user_1');

    expect(result).toHaveLength(1);
    expect(result[0].level).toBe('CRITICAL');
  });
});
