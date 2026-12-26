import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { EntitlementService } from './entitlement.service.js';

function makeMockPrisma(): any {
  return {
    subscription: { findUnique: vi.fn() },
    farm: { count: vi.fn() },
    field: { count: vi.fn() },
    usageCounter: { findFirst: vi.fn() },
  } as any;
}

function makeMockOrgAccess(): any {
  return { requireMembership: vi.fn() } as any;
}

const NOW = Date.now();
const DAY = 24 * 60 * 60 * 1000;

function sub(overrides: Record<string, unknown> = {}) {
  return {
    id: 'sub_1',
    plan: 'PRO',
    status: 'ACTIVE',
    currentPeriodEnd: new Date(NOW + 30 * DAY),
    trialEnd: null,
    ...overrides,
  };
}

describe('EntitlementService - data access mode (restricted access on expiry)', () => {
  let prisma: any;
  let orgAccess: any;
  let service: EntitlementService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    orgAccess = makeMockOrgAccess();
    service = new EntitlementService(prisma, orgAccess);
  });

  it('no subscription -> FULL (free tier)', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(null);
    await expect(service.resolveAccessMode('user_1')).resolves.toBe('FULL');
  });

  it('ACTIVE within period -> FULL', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(sub());
    await expect(service.resolveAccessMode('user_1')).resolves.toBe('FULL');
  });

  it('ACTIVE but past period end -> READ_ONLY', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      sub({ currentPeriodEnd: new Date(NOW - DAY) }),
    );
    await expect(service.resolveAccessMode('user_1')).resolves.toBe('READ_ONLY');
  });

  it('TRIAL within trialEnd -> FULL', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      sub({ status: 'TRIAL', trialEnd: new Date(NOW + 5 * DAY) }),
    );
    await expect(service.resolveAccessMode('user_1')).resolves.toBe('FULL');
  });

  it('TRIAL past trialEnd -> READ_ONLY', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      sub({ status: 'TRIAL', trialEnd: new Date(NOW - DAY) }),
    );
    await expect(service.resolveAccessMode('user_1')).resolves.toBe('READ_ONLY');
  });

  it('EXPIRED -> READ_ONLY (data preserved, not deleted)', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      sub({ status: 'EXPIRED' }),
    );
    await expect(service.resolveAccessMode('user_1')).resolves.toBe('READ_ONLY');
  });

  it('CANCELLED -> READ_ONLY', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      sub({ status: 'CANCELLED' }),
    );
    await expect(service.resolveAccessMode('user_1')).resolves.toBe('READ_ONLY');
  });

  it('SUSPENDED -> READ_ONLY', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      sub({ status: 'SUSPENDED' }),
    );
    await expect(service.resolveAccessMode('user_1')).resolves.toBe('READ_ONLY');
  });

  it('PAST_DUE -> READ_ONLY (grace, not suspended)', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      sub({ status: 'PAST_DUE' }),
    );
    await expect(service.resolveAccessMode('user_1')).resolves.toBe('READ_ONLY');
  });

  it('organization subscription requires membership', async () => {
    (orgAccess.requireMembership as any).mockResolvedValue({});
    (prisma.subscription.findUnique as any).mockResolvedValue(
      sub({ organizationId: 'org_a' }),
    );
    await service.resolveAccessMode('user_1', 'org_a');
    expect(orgAccess.requireMembership).toHaveBeenCalledWith('org_a', 'user_1');
  });

  it('assertWriteAllowed: passes when FULL', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(sub());
    await expect(service.assertWriteAllowed('user_1')).resolves.toBeUndefined();
  });

  it('assertWriteAllowed: throws when READ_ONLY (expired)', async () => {
    (prisma.subscription.findUnique as any).mockResolvedValue(
      sub({ status: 'EXPIRED' }),
    );
    await expect(service.assertWriteAllowed('user_1')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});