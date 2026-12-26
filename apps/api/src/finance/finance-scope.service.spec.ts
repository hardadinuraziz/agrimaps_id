import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { FinanceScopeService } from './finance-scope.service.js';
import type { UserRole } from '../prisma/prisma.types.js';

function makeMockPrisma(): any {
  return {
    financeEntity: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    financeAuditEvent: {
      create: vi.fn(),
    },
  } as any;
}

function makeMockOrgAccess(): any {
  return {
    requireMembership: vi.fn(),
    requireRole: vi.fn(),
  } as any;
}

function platformEntity(overrides: Record<string, unknown> = {}) {
  return {
    id: 'fe_platform',
    key: 'platform',
    name: 'AgriMap AI',
    scope: 'PLATFORM',
    functionalCurrency: 'IDR',
    reportingCurrency: 'IDR',
    accountingPeriod: null,
    timezone: 'Asia/Jakarta',
    country: 'ID',
    taxConfig: {},
    organizationId: null,
    ...overrides,
  };
}

function orgEntity(overrides: Record<string, unknown> = {}) {
  return {
    id: 'fe_org_a',
    key: 'org-a-finance',
    name: 'Org A Finance',
    scope: 'ORGANIZATION',
    functionalCurrency: 'IDR',
    reportingCurrency: 'IDR',
    accountingPeriod: null,
    timezone: 'Asia/Jakarta',
    country: 'ID',
    taxConfig: {},
    organizationId: 'org_a',
    ...overrides,
  };
}

describe('FinanceScopeService - dual-scope isolation', () => {
  let prisma: any;
  let orgAccess: any;
  let service: FinanceScopeService;

  const userId = 'user_a';
  const adminRole: UserRole = 'ADMIN';
  const farmerRole: UserRole = 'FARMER';

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma();
    orgAccess = makeMockOrgAccess();
    service = new FinanceScopeService(prisma, orgAccess);
  });

  it('PLATFORM entity: ADMIN is allowed', async () => {
    (prisma.financeEntity.findUnique as any).mockResolvedValue(platformEntity());

    const entity = await service.assertCanAccess(userId, adminRole, 'fe_platform');

    expect(entity.id).toBe('fe_platform');
    expect(orgAccess.requireMembership).not.toHaveBeenCalled();
  });

  it('PLATFORM entity: non-ADMIN is forbidden (org users cannot access platform finance)', async () => {
    (prisma.financeEntity.findUnique as any).mockResolvedValue(platformEntity());

    await expect(
      service.assertCanAccess(userId, farmerRole, 'fe_platform'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('ORGANIZATION entity: member is allowed', async () => {
    (prisma.financeEntity.findUnique as any).mockResolvedValue(orgEntity());
    (orgAccess.requireMembership as any).mockResolvedValue({
      role: 'MEMBER',
      userId,
      organizationId: 'org_a',
    });

    const entity = await service.assertCanAccess(userId, farmerRole, 'fe_org_a');

    expect(entity.id).toBe('fe_org_a');
    expect(orgAccess.requireMembership).toHaveBeenCalledWith('org_a', userId);
  });

  it('ORGANIZATION entity: non-member is rejected (Customer A cannot access Customer B)', async () => {
    (prisma.financeEntity.findUnique as any).mockResolvedValue(orgEntity());
    (orgAccess.requireMembership as any).mockRejectedValue(
      new NotFoundException('Organization not found.'),
    );

    await expect(
      service.assertCanAccess(userId, farmerRole, 'fe_org_a'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('ORGANIZATION entity: platform ADMIN without membership is still rejected (no auto customer access)', async () => {
    (prisma.financeEntity.findUnique as any).mockResolvedValue(orgEntity());
    (orgAccess.requireMembership as any).mockRejectedValue(
      new NotFoundException('Organization not found.'),
    );

    await expect(
      service.assertCanAccess(userId, adminRole, 'fe_org_a'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(orgAccess.requireMembership).toHaveBeenCalledWith('org_a', userId);
  });

  it('unknown entity: throws NotFoundException', async () => {
    (prisma.financeEntity.findUnique as any).mockResolvedValue(null);

    await expect(
      service.assertCanAccess(userId, adminRole, 'missing'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('ORGANIZATION entity without organizationId is forbidden', async () => {
    (prisma.financeEntity.findUnique as any).mockResolvedValue(
      orgEntity({ organizationId: null }),
    );

    await expect(
      service.assertCanAccess(userId, farmerRole, 'fe_org_a'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('assertPlatformAccess: ADMIN resolves the platform entity', async () => {
    (prisma.financeEntity.findFirst as any).mockResolvedValue(platformEntity());

    const entity = await service.assertPlatformAccess(userId, adminRole);

    expect(entity.id).toBe('fe_platform');
  });

  it('assertPlatformAccess: non-ADMIN is forbidden', async () => {
    await expect(
      service.assertPlatformAccess(userId, farmerRole),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('getPlatformFinanceEntity: throws when none is configured', async () => {
    (prisma.financeEntity.findFirst as any).mockResolvedValue(null);

    await expect(service.getPlatformFinanceEntity()).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('getOrganizationFinanceEntity: throws when none is configured', async () => {
    (prisma.financeEntity.findFirst as any).mockResolvedValue(null);

    await expect(
      service.getOrganizationFinanceEntity('org_a'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('recordAudit: persists an append-only audit event', async () => {
    (prisma.financeAuditEvent.create as any).mockResolvedValue({ id: 'audit_1' });

    await service.recordAudit({
      financeEntityId: 'fe_platform',
      actorId: userId,
      action: 'TEST_ACTION',
      entityType: 'JournalEntry',
      entityId: 'je_1',
    });

    expect(prisma.financeAuditEvent.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        financeEntityId: 'fe_platform',
        actorId: userId,
        action: 'TEST_ACTION',
        entityType: 'JournalEntry',
        entityId: 'je_1',
      }),
    });
  });
});