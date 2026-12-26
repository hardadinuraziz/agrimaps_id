import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { GlobalBillingService } from './global-billing.service.js';

type MockMembership = {
  role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
  userId: string;
  organizationId: string;
};

describe('OrganizationAccessService - requireRole authorization', () => {
  let prisma: PrismaService;
  let access: OrganizationAccessService;

  const orgId = 'org_123';
  const userId = 'user_456';

  const mockMembership = (role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER') => ({
    role,
    userId,
    organizationId: orgId,
  });

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = new PrismaService();
    (prisma as any).membership = {
      findUnique: vi.fn(),
    };
    access = new OrganizationAccessService(prisma as any);
  });

  it('OWNER: allowed', async () => {
    (prisma.membership.findUnique as any).mockImplementation(({ where }: { where: { organizationId_userId: { organizationId: string; userId: string } } }) => {
      if (where.organizationId_userId.organizationId === orgId && where.organizationId_userId.userId === userId) {
        return Promise.resolve(mockMembership('OWNER'));
      }
      return Promise.resolve(null);
    });
    const result = await access.requireRole(orgId, userId, ['OWNER', 'ADMIN']);
    expect(result.role).toBe('OWNER');
  });

  it('ADMIN: allowed', async () => {
    (prisma.membership.findUnique as any).mockImplementation(({ where }: { where: { organizationId_userId: { organizationId: string; userId: string } } }) => {
      if (where.organizationId_userId.organizationId === orgId && where.organizationId_userId.userId === userId) {
        return Promise.resolve(mockMembership('ADMIN'));
      }
      return Promise.resolve(null);
    });
    const result = await access.requireRole(orgId, userId, ['OWNER', 'ADMIN']);
    expect(result.role).toBe('ADMIN');
  });

  it('MEMBER: forbidden for OWNER/ADMIN-only operations', async () => {
    (prisma.membership.findUnique as any).mockImplementation(({ where }: { where: { organizationId_userId: { organizationId: string; userId: string } } }) => {
      if (where.organizationId_userId.organizationId === orgId && where.organizationId_userId.userId === userId) {
        return Promise.resolve(mockMembership('MEMBER'));
      }
      return Promise.resolve(null);
    });
    await expect(
      access.requireRole(orgId, userId, ['OWNER', 'ADMIN']),
    ).rejects.toThrow(ForbiddenException);
  });

  it('VIEWER: forbidden for OWNER/ADMIN-only operations', async () => {
    (prisma.membership.findUnique as any).mockImplementation(({ where }: { where: { organizationId_userId: { organizationId: string; userId: string } } }) => {
      if (where.organizationId_userId.organizationId === orgId && where.organizationId_userId.userId === userId) {
        return Promise.resolve(mockMembership('VIEWER'));
      }
      return Promise.resolve(null);
    });
    await expect(
      access.requireRole(orgId, userId, ['OWNER', 'ADMIN']),
    ).rejects.toThrow(ForbiddenException);
  });

  it('Non-member: forbidden', async () => {
    (prisma.membership.findUnique as any).mockResolvedValue(null);
    await expect(
      access.requireRole(orgId, userId, ['OWNER', 'ADMIN']),
    ).rejects.toThrow(NotFoundException);
  });

  it('User from another organization: forbidden', async () => {
    (prisma.membership.findUnique as any).mockResolvedValue(null);
    await expect(
      access.requireRole('org_other', userId, ['OWNER', 'ADMIN']),
    ).rejects.toThrow(NotFoundException);
  });

  it('Organization ID manipulation: forbidden when user is not member', async () => {
    (prisma.membership.findUnique as any).mockResolvedValue(null);
    await expect(
      access.requireRole('org_manipulated', userId, ['OWNER', 'ADMIN']),
    ).rejects.toThrow(NotFoundException);
  });
});

describe('GlobalBillingService - organization subscription authorization', () => {
  let prisma: PrismaService;
  let billing: GlobalBillingService;
  let orgAccess: OrganizationAccessService;

  const orgId = 'org_123';
  const userId = 'user_456';
  const anotherOrgId = 'org_other';

  function setupMembership(role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER', targetUserId = userId, targetOrgId = orgId) {
    (prisma.membership.findUnique as any).mockImplementation(({ where }: { where: { organizationId_userId: { organizationId: string; userId: string } } }) => {
      const { organizationId, userId: uid } = where.organizationId_userId;
      if (organizationId === targetOrgId && uid === targetUserId) {
        return Promise.resolve({ role, userId: targetUserId, organizationId: targetOrgId });
      }
      return Promise.resolve(null);
    });
  }

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = new PrismaService();

    (prisma as any).membership = {
      findUnique: vi.fn(),
    };
    (prisma as any).paymentProviderSubscription = {
      findFirst: vi.fn().mockResolvedValue(null),
    };
    (prisma as any).subscription = {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn().mockResolvedValue({ id: 'sub_1', status: 'CANCELLED' }),
    };

    orgAccess = new OrganizationAccessService(prisma as any);

    const providerRegistry = {
      routeProvider: vi.fn().mockReturnValue({
        getProviderName: vi.fn().mockReturnValue('mock'),
        createCheckoutSession: vi.fn().mockResolvedValue({
          sessionId: 'sess_1',
          sessionUrl: 'http://example.com',
          metadata: { userId },
        }),
      }),
      getProvider: vi.fn(),
    } as any;

    const entitlementService = {
      checkEntitlements: vi.fn(),
      checkEntitlement: vi.fn(),
      checkQuota: vi.fn(),
    } as any;

    const billingService = {
      getQuote: vi.fn().mockResolvedValue({ amount: 2500000, currency: 'IDR' }),
      getSubscription: vi.fn(),
    } as any;

    billing = new GlobalBillingService(
      prisma as any,
      providerRegistry,
      entitlementService,
      billingService,
      orgAccess,
    );
  });

  it('OWNER: can create organization subscription', async () => {
    setupMembership('OWNER');
    (prisma.subscription.create as any).mockResolvedValue({
      id: 'sub_1',
      plan: 'PRO',
      status: 'PENDING',
      amount: 2500000,
      currency: 'IDR',
      interval: 'MONTHLY',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(),
    });

    const result = await billing.createSubscription({
      userId,
      organizationId: orgId,
      plan: 'PRO',
      currency: 'IDR',
      interval: 'month',
    });

    expect(result.subscriptionId).toBe('sub_1');
  });

  it('ADMIN: can create organization subscription', async () => {
    setupMembership('ADMIN');
    (prisma.subscription.create as any).mockResolvedValue({
      id: 'sub_1',
      plan: 'PRO',
      status: 'PENDING',
      amount: 2500000,
      currency: 'IDR',
      interval: 'MONTHLY',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(),
    });

    const result = await billing.createSubscription({
      userId,
      organizationId: orgId,
      plan: 'PRO',
      currency: 'IDR',
      interval: 'month',
    });

    expect(result.subscriptionId).toBe('sub_1');
  });

  it('MEMBER: cannot create organization subscription', async () => {
    setupMembership('MEMBER');

    await expect(
      billing.createSubscription({
        userId,
        organizationId: orgId,
        plan: 'PRO',
        currency: 'IDR',
        interval: 'month',
      }),
    ).rejects.toThrow();
  });

  it('VIEWER: cannot create organization subscription', async () => {
    setupMembership('VIEWER');

    await expect(
      billing.createSubscription({
        userId,
        organizationId: orgId,
        plan: 'PRO',
        currency: 'IDR',
        interval: 'month',
      }),
    ).rejects.toThrow();
  });

  it('Non-member: cannot create organization subscription', async () => {
    setupMembership('OWNER', 'other_user', orgId); // different user, returns null for userId

    await expect(
      billing.createSubscription({
        userId,
        organizationId: orgId,
        plan: 'PRO',
        currency: 'IDR',
        interval: 'month',
      }),
    ).rejects.toThrow();
  });

  it('User from another organization: cannot create subscription in target org', async () => {
    setupMembership('OWNER', 'other_user', anotherOrgId);

    await expect(
      billing.createSubscription({
        userId,
        organizationId: orgId,
        plan: 'PRO',
        currency: 'IDR',
        interval: 'month',
      }),
    ).rejects.toThrow();
  });

  it('OWNER: can cancel organization subscription', async () => {
    setupMembership('OWNER');
    (prisma.subscription.findFirst as any).mockResolvedValue({
      id: 'sub_1',
      userId: null,
      organizationId: orgId,
    });

    const result = await billing.cancelSubscription('sub_1', userId, orgId);
    expect(result.status).toBe('CANCELLED');
  });

  it('MEMBER: cannot cancel organization subscription', async () => {
    setupMembership('MEMBER');
    (prisma.subscription.findFirst as any).mockResolvedValue({
      id: 'sub_1',
      userId: null,
      organizationId: orgId,
    });

    await expect(
      billing.cancelSubscription('sub_1', userId, orgId),
    ).rejects.toThrow();
  });

  it('Subscription ownership mismatch: individual subscription cannot be cancelled by another user', async () => {
    (prisma.subscription.findFirst as any).mockResolvedValue({
      id: 'sub_1',
      userId: 'other_user',
      organizationId: null,
    });

    await expect(
      billing.cancelSubscription('sub_1', userId),
    ).rejects.toThrow(ForbiddenException);
  });

  it('OWNER: can update organization subscription plan', async () => {
    setupMembership('OWNER');
    (prisma.subscription.findFirst as any).mockResolvedValue({
      id: 'sub_1',
      userId: null,
      organizationId: orgId,
    });

    const result = await billing.updateSubscription('sub_1', userId, 'ENTERPRISE', orgId);
    expect(result.id).toBe('sub_1');
  });

  it('VIEWER: cannot update organization subscription plan', async () => {
    setupMembership('VIEWER');
    (prisma.subscription.findFirst as any).mockResolvedValue({
      id: 'sub_1',
      userId: null,
      organizationId: orgId,
    });

    await expect(
      billing.updateSubscription('sub_1', userId, 'ENTERPRISE', orgId),
    ).rejects.toThrow();
  });

  it('Organization ID manipulation: cannot update subscription in different org', async () => {
    setupMembership('OWNER', 'other_user', anotherOrgId);
    (prisma.subscription.findFirst as any).mockResolvedValue({
      id: 'sub_1',
      userId: null,
      organizationId: orgId,
    });

    await expect(
      billing.updateSubscription('sub_1', userId, 'ENTERPRISE', orgId),
    ).rejects.toThrow();
  });
});
