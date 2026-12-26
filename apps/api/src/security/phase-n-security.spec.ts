import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';
import { CustomerSuccessOpsService } from '../customer-success-ops/customer-success-ops.service.js';
import { EnterpriseIntegrationService } from '../enterprise-integration/enterprise-integration.service.js';
import { AIService } from '../ai-support/ai-support.service.js';

function makeMockPrisma(tables: Record<string, string[]>): any {
  const result: Record<string, any> = {};
  for (const [table, methods] of Object.entries(tables)) {
    result[table] = {};
    for (const method of methods) {
      result[table][method] = vi.fn();
    }
  }
  return result as any;
}

function makeMockOrgAccess(): any {
  return {
    requireMembership: vi.fn(),
  } as any;
}

function makeMockAudit(): any {
  return {
    log: vi.fn(),
  } as any;
}

const ORG_A = 'org_a';
const ORG_B = 'org_b';
const USER_A = 'user_a';
const USER_B = 'user_b';

describe('Phase N - Security & Tenant Isolation', () => {
  let prisma: any;
  let access: any;
  let audit: any;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma({
      customerLifecycle: ['findUnique'],
      customerSuccessPlan: ['findMany', 'findUnique', 'create', 'update', 'delete'],
      customerSuccessMilestone: ['findUnique', 'create', 'update', 'deleteMany'],
      customerSuccessTask: ['findMany', 'findUnique', 'create', 'update', 'delete', 'count'],
      integration: ['findFirst', 'findMany', 'findUnique', 'create', 'update', 'delete', 'count'],
      supportAIAnalysis: ['findUnique', 'create'],
      slaPolicy: ['findMany', 'findUnique'],
      supportTicket: ['findUnique'],
    });
    access = makeMockOrgAccess();
    audit = makeMockAudit();
    (access.requireMembership as any).mockResolvedValue({
      role: 'ADMIN',
      userId: USER_A,
      organizationId: ORG_A,
    });
  });

  describe('CustomerSuccessOpsService - tenant isolation', () => {
    it('rejects cross-organization plan access', async () => {
      const service = new CustomerSuccessOpsService(prisma, access, audit);
      prisma.customerSuccessPlan.findUnique.mockResolvedValue({
        id: 'p1',
        organizationId: ORG_B,
      });

      await expect(
        service.getPlan('p1', ORG_A, USER_A),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects cross-organization task access', async () => {
      const service = new CustomerSuccessOpsService(prisma, access, audit);
      prisma.customerSuccessTask.findUnique.mockResolvedValue({
        id: 't1',
        organizationId: ORG_B,
      });

      await expect(
        service.updateTask('t1', ORG_A, USER_A, {}),
      ).rejects.toThrow(ConflictException);
    });

    it('calls requireMembership for org-scoped operations', async () => {
      const service = new CustomerSuccessOpsService(prisma, access, audit);
      const now = new Date();
      prisma.customerSuccessPlan.findMany.mockResolvedValue([{
        id: 'p1',
        organizationId: ORG_A,
        customerLifecycleId: 'l1',
        title: 'Plan',
        description: null,
        status: 'DRAFT',
        startDate: now,
        targetDate: null,
        completedAt: null,
        createdBy: USER_A,
        createdAt: now,
        updatedAt: now,
        _count: { milestones: 0, tasks: 0 },
      }]);

      await service.listPlans(ORG_A, USER_A);

      expect(access.requireMembership).toHaveBeenCalledWith(ORG_A, USER_A);
    });

    it('logs audit on plan create', async () => {
      const service = new CustomerSuccessOpsService(prisma, access, audit);
      prisma.customerLifecycle.findUnique.mockResolvedValue({
        id: 'l1',
        organizationId: ORG_A,
      });
      prisma.customerSuccessPlan.create.mockResolvedValue({
        id: 'p1',
        organizationId: ORG_A,
        customerLifecycleId: 'l1',
        title: 'Plan',
        status: 'DRAFT',
        createdBy: USER_A,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await service.createPlan(
        ORG_A,
        USER_A,
        { customerLifecycleId: 'l1', title: 'Plan', startDate: new Date().toISOString() },
      );

      expect(audit.log).toHaveBeenCalled();
    });
  });

  describe('EnterpriseIntegrationService - tenant isolation', () => {
    it('rejects cross-organization integration access', async () => {
      const service = new EnterpriseIntegrationService(prisma, access, audit);
      prisma.integration.findUnique.mockResolvedValue({
        id: 'i1',
        organizationId: ORG_B,
      });

      await expect(
        service.getIntegration('i1', ORG_A, USER_A),
      ).rejects.toThrow(ConflictException);
    });

    it('calls requireMembership for org-scoped operations', async () => {
      const service = new EnterpriseIntegrationService(prisma, access, audit);
      const now = new Date();
      prisma.integration.findMany.mockResolvedValue([{
        id: 'i1',
        organizationId: ORG_A,
        type: 'WEATHER',
        provider: 'test',
        status: 'CONNECTED',
        config: {},
        credentials: {},
        lastSyncedAt: null,
        createdAt: now,
        updatedAt: now,
      }]);
      prisma.integration.count.mockResolvedValue(1);

      await service.listIntegrations(ORG_A, USER_A, {});

      expect(access.requireMembership).toHaveBeenCalledWith(ORG_A, USER_A);
    });
  });

  describe('AIService - tenant isolation', () => {
    it('rejects cross-organization AI analysis access', async () => {
      const service = new AIService(prisma, access, audit);
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 'a1',
        organizationId: ORG_B,
      });

      await expect(
        service.getAnalysisHistory('a1', ORG_A, USER_A),
      ).rejects.toThrow(ConflictException);
    });
  });
});
