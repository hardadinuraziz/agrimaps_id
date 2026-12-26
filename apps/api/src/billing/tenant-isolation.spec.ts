import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EntitlementService } from './entitlement.service.js';

function makeMockPrisma(): any {
  return {
    subscription: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    farm: {
      count: vi.fn(),
    },
    field: {
      count: vi.fn(),
    },
    subscriptionAddOn: {
      findMany: vi.fn(),
    },
    usageCounter: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
      create: vi.fn(),
      deleteMany: vi.fn(),
    },
    invoice: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    payment: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    webhookEvent: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn().mockImplementation(async (fn: any) => fn),
  } as any;
}

function makeMockOrgAccess(): any {
  return {
    requireMembership: vi.fn(),
    requireRole: vi.fn(),
  } as any;
}

describe('EntitlementService - tenant isolation', () => {
  let prisma: any;
  let orgAccess: any;
  let service: EntitlementService;

  const orgA = 'org_a';
  const orgB = 'org_b';
  const userA = 'user_a';
  const userB = 'user_b';

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    orgAccess = makeMockOrgAccess();
    service = new EntitlementService(prisma, orgAccess);
    (orgAccess.requireMembership as any).mockResolvedValue({
      role: 'OWNER',
      userId: userA,
      organizationId: orgA,
    });
  });

  it('checkEntitlements: org-scoped query constrains by organizationId', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_a',
      plan: 'PRO',
      status: 'ACTIVE',
      organizationId: orgA,
      userId: null,
    });

    await service.checkEntitlements(userA, orgA);

    expect(prisma.subscription.findUnique).toHaveBeenCalledWith({
      where: { organizationId: orgA },
    });
    expect(orgAccess.requireMembership).toHaveBeenCalledWith(orgA, userA);
  });

  it('checkEntitlements: individual query constrains by userId', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_ind',
      plan: 'PRO',
      status: 'ACTIVE',
      userId: userA,
      organizationId: null,
    });

    await service.checkEntitlements(userA);

    expect(prisma.subscription.findUnique).toHaveBeenCalledWith({
      where: { userId: userA },
    });
  });

  it('checkQuota: org-scoped requires membership', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_a',
      plan: 'PRO',
      organizationId: orgA,
      userId: null,
    });
    (prisma.usageCounter.findFirst as any).mockResolvedValue(null);

    await service.checkQuota(userA, 'farms.count', 1, orgA);

    expect(orgAccess.requireMembership).toHaveBeenCalledWith(orgA, userA);
    expect(prisma.subscription.findUnique).toHaveBeenCalledWith({
      where: { organizationId: orgA },
    });
  });

  it('checkQuota: individual query constrains by userId', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_ind',
      plan: 'PRO',
      userId: userA,
      organizationId: null,
    });
    (prisma.usageCounter.findFirst as any).mockResolvedValue(null);

    await service.checkQuota(userA, 'farms.count', 1);

    expect(prisma.subscription.findUnique).toHaveBeenCalledWith({
      where: { userId: userA },
    });
  });

  it('reserveUsage: org-scoped requires membership', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_a',
      plan: 'PRO',
      organizationId: orgA,
      userId: null,
    });
    (prisma.usageCounter.updateMany as any).mockResolvedValue({ count: 1 });

    await service.reserveUsage(userA, 'farms.count', 1, 300, orgA);

    expect(orgAccess.requireMembership).toHaveBeenCalledWith(orgA, userA);
    expect(prisma.subscription.findUnique).toHaveBeenCalledWith({
      where: { organizationId: orgA },
    });
  });

  it('commitReservation: org-scoped constrains by organizationId', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_a',
      plan: 'PRO',
      organizationId: orgA,
      userId: null,
    });
    (prisma.usageCounter.updateMany as any).mockResolvedValue({ count: 1 });

    await service.commitReservation(userA, 'farms.count', 1, orgA);

    expect(orgAccess.requireMembership).toHaveBeenCalledWith(orgA, userA);
    expect(prisma.subscription.findUnique).toHaveBeenCalledWith({
      where: { organizationId: orgA },
    });
  });

  it('releaseReservation: org-scoped constrains by organizationId', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_a',
      plan: 'PRO',
      organizationId: orgA,
      userId: null,
    });
    (prisma.usageCounter.updateMany as any).mockResolvedValue({ count: 1 });

    await service.releaseReservation(userA, 'farms.count', 1, orgA);

    expect(orgAccess.requireMembership).toHaveBeenCalledWith(orgA, userA);
    expect(prisma.subscription.findUnique).toHaveBeenCalledWith({
      where: { organizationId: orgA },
    });
  });

  it('resetRecurringQuota: org-scoped constrains by organizationId', async () => {
    (prisma.subscription.findFirst as any).mockResolvedValue({
      id: 'sub_a',
      plan: 'PRO',
      organizationId: orgA,
      userId: null,
    });
    (prisma.usageCounter.updateMany as any).mockResolvedValue({ count: 1 });

    await service.resetRecurringQuota('sub_a', userA, orgA);

    expect(prisma.subscription.findFirst).toHaveBeenCalledWith({
      where: { id: 'sub_a', organizationId: orgA },
    });
  });

  it('OWNER from org A cannot access org B subscription', async () => {
    (orgAccess.requireMembership as any).mockRejectedValue(
      new NotFoundException('Organization not found.'),
    );

    await expect(
      service.checkEntitlements(userA, orgB),
    ).rejects.toThrow(NotFoundException);
  });

  it('MEMBER can access entitlement check (membership only required)', async () => {
    (orgAccess.requireMembership as any).mockResolvedValue({
      role: 'MEMBER',
      userId: userA,
      organizationId: orgA,
    });
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_a',
      plan: 'FREE',
      status: 'ACTIVE',
      organizationId: orgA,
      userId: null,
    });

    await expect(
      service.checkEntitlements(userA, orgA),
    ).resolves.toBeDefined();
  });

  it('Non-member cannot access organization billing', async () => {
    (orgAccess.requireMembership as any).mockRejectedValue(
      new NotFoundException('Organization not found.'),
    );

    await expect(
      service.checkEntitlements(userA, orgB),
    ).rejects.toThrow(NotFoundException);
  });

  it('Usage counts are tenant-scoped: farm count uses organizationId', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_a',
      plan: 'PRO',
      status: 'ACTIVE',
      organizationId: orgA,
      userId: null,
    });
    (prisma.farm.count as any).mockResolvedValue(5);

    const result = await service.checkEntitlements(userA, orgA);

    expect(prisma.farm.count).toHaveBeenCalledWith({
      where: { organizationId: orgA },
    });
    expect(result.entitlements.find((c) => c.key === 'farms.max_count')?.currentUsage).toBe(5);
  });

  it('Usage counts are tenant-scoped: field count uses farm.organizationId', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_a',
      plan: 'PRO',
      status: 'ACTIVE',
      organizationId: orgA,
      userId: null,
    });
    (prisma.field.count as any).mockResolvedValue(10);

    const result = await service.checkEntitlements(userA, orgA);

    expect(prisma.field.count).toHaveBeenCalledWith({
      where: { farm: { organizationId: orgA } },
    });
    expect(result.entitlements.find((c) => c.key === 'fields.max_count')?.currentUsage).toBe(10);
  });

  it('Individual usage counts are user-scoped: farm count uses userId', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_ind',
      plan: 'PRO',
      status: 'ACTIVE',
      userId: userA,
      organizationId: null,
    });
    (prisma.farm.count as any).mockResolvedValue(3);

    const result = await service.checkEntitlements(userA);

    expect(prisma.farm.count).toHaveBeenCalledWith({
      where: { userId: userA },
    });
    expect(result.entitlements.find((c) => c.key === 'farms.max_count')?.currentUsage).toBe(3);
  });
});

describe('EntitlementService - quota concurrency (mock)', () => {
  let prisma: any;
  let orgAccess: any;
  let service: EntitlementService;

  const orgA = 'org_a';
  const userA = 'user_a';

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    orgAccess = makeMockOrgAccess();
    service = new EntitlementService(prisma, orgAccess);
    (orgAccess.requireMembership as any).mockResolvedValue({
      role: 'OWNER',
      userId: userA,
      organizationId: orgA,
    });
  });

  it('reserveUsage: atomic conditional increment prevents over-reservation', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_a',
      plan: 'FREE',
      organizationId: orgA,
      userId: null,
    });
    (prisma.usageCounter.updateMany as any).mockResolvedValue({ count: 0 });
    (prisma.usageCounter.findFirst as any).mockResolvedValue({
      value: 0,
    });

    await expect(
      service.reserveUsage(userA, 'satellite.processing', 1, 300, orgA),
    ).rejects.toThrow();
  });

  it('commitReservation: atomic conditional decrement prevents double commit', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_a',
      plan: 'PRO',
      organizationId: orgA,
      userId: null,
    });
    (prisma.usageCounter.updateMany as any).mockResolvedValue({ count: 0 });

    await expect(
      service.commitReservation(userA, 'farms.count', 5, orgA),
    ).rejects.toThrow();
  });

  it('releaseReservation: atomic conditional release prevents negative value', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_a',
      plan: 'PRO',
      organizationId: orgA,
      userId: null,
    });
    (prisma.usageCounter.updateMany as any).mockResolvedValue({ count: 0 });

    await expect(
      service.releaseReservation(userA, 'farms.count', 1, orgA),
    ).rejects.toThrow();
  });

  it('Unlimited quota: limit null allows any reservation', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue({
      id: 'sub_a',
      plan: 'ENTERPRISE',
      organizationId: orgA,
      userId: null,
    });
    (prisma.usageCounter.updateMany as any).mockResolvedValue({ count: 1 });

    const result = await service.reserveUsage(
      userA,
      'satellite.imagery',
      1000,
      300,
      orgA,
    );
    expect(result.quantity).toBe(1000);
  });
});
