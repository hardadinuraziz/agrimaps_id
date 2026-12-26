import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';
import { SupportTicketService } from '../support/support-ticket.service.js';
import { SupportTicketCommentService } from '../support/support-ticket-comment.service.js';
import { CustomerDocumentService } from '../documents/customer-document.service.js';
import { CustomerHealthScoreService } from '../customer-success/customer-health-score.service.js';
import { CustomerNotificationService } from '../notifications/customer-notification.service.js';
import { CustomerOnboardingService } from '../onboarding/customer-onboarding.service.js';
import { CustomerActivityService } from '../customers/activities/customer-activity.service.js';
import { CustomerNoteService } from '../customers/notes/customer-note.service.js';
import { CustomerFollowUpService } from '../customers/follow-ups/customer-follow-up.service.js';
import { OrganizationProfileService } from '../organizations/profile/organization-profile.service.js';

function makeMockPrisma(tables: Record<string, any>): any {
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
    logLifecycleChange: vi.fn(),
    logSupportTicket: vi.fn(),
    logSupportTicketComment: vi.fn(),
    logCustomerDocument: vi.fn(),
    logCustomerOnboarding: vi.fn(),
    logCustomerHealthScore: vi.fn(),
    logCustomerNotification: vi.fn(),
    logOrganizationProfile: vi.fn(),
    logCustomerActivity: vi.fn(),
    logCustomerNote: vi.fn(),
    logCustomerFollowUp: vi.fn(),
    logOrganizationDepartment: vi.fn(),
  } as any;
}

function makeMockSubscription(): any {
  return {
    getActivePlan: vi.fn(),
    getSubscription: vi.fn(),
  } as any;
}

const ORG_A = 'org_a';
const ORG_B = 'org_b';
const USER_A = 'user_a';
const USER_B = 'user_b';

describe('Phase M - Security & Tenant Isolation', () => {
  let prisma: any;
  let access: any;
  let audit: any;

  beforeEach(() => {
    vi.restoreAllMocks();
    prisma = makeMockPrisma({
      supportTicket: ['findMany', 'findUnique', 'create', 'update', 'delete'],
      supportTicketComment: ['findMany', 'findUnique', 'create', 'update', 'delete'],
      customerDocument: ['findMany', 'findUnique', 'create', 'update', 'delete'],
      customerHealthScore: ['findMany', 'findUnique', 'create', 'delete'],
      customerNotification: ['findMany', 'findUnique', 'create', 'update', 'updateMany', 'delete'],
      customerOnboarding: ['findMany', 'findUnique', 'create', 'update', 'delete'],
      customerLifecycle: ['findUnique'],
      customerActivity: ['findMany', 'findUnique', 'create', 'update', 'delete'],
      customerNote: ['findMany', 'findUnique', 'create', 'update', 'delete'],
      customerFollowUp: ['findMany', 'findUnique', 'create', 'update', 'delete'],
      organizationProfile: ['findUnique', 'create', 'update', 'delete'],
      administratorAuditLog: ['create'],
    });
    access = makeMockOrgAccess();
    audit = makeMockAudit();
    (access.requireMembership as any).mockResolvedValue({
      role: 'ADMIN',
      userId: USER_A,
      organizationId: ORG_A,
    });
  });

  describe('SupportTicketService - tenant isolation', () => {
    it('rejects cross-organization ticket access', async () => {
      const service = new SupportTicketService(prisma, access, audit, makeMockSubscription());
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 't1',
        organizationId: ORG_B,
      });

      await expect(
        service.get('t1', ORG_A, USER_A),
      ).rejects.toThrow(ConflictException);
    });

    it('calls requireMembership for org-scoped operations', async () => {
      const service = new SupportTicketService(prisma, access, audit, makeMockSubscription());
      prisma.supportTicket.findMany.mockResolvedValue([{ id: 't1' }]);

      await service.list(ORG_A, USER_A);

      expect(access.requireMembership).toHaveBeenCalledWith(ORG_A, USER_A);
    });

    it('logs audit on ticket create', async () => {
      const service = new SupportTicketService(prisma, access, audit, makeMockSubscription());
      prisma.supportTicket.create.mockResolvedValue({
        id: 't1',
        subject: 'Login issue',
        organizationId: ORG_A,
      });

      await service.create(ORG_A, { subject: 'Login issue' }, USER_A);

      expect(audit.logSupportTicket).toHaveBeenCalled();
    });

    it('logs audit on ticket delete', async () => {
      const service = new SupportTicketService(prisma, access, audit, makeMockSubscription());
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 't1',
        organizationId: ORG_A,
        status: 'OPEN',
        subject: 'Login issue',
      });
      prisma.supportTicket.delete.mockResolvedValue({ id: 't1' });

      await service.remove('t1', ORG_A, USER_A);

      expect(audit.logSupportTicket).toHaveBeenCalledWith(
        USER_A,
        't1',
        'SUPPORT_TICKET_DELETED',
        expect.anything(),
        undefined,
      );
    });
  });

  describe('SupportTicketCommentService - tenant isolation', () => {
    it('rejects cross-organization comment access', async () => {
      const service = new SupportTicketCommentService(prisma, access, audit);
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 't1',
        organizationId: ORG_B,
      });

      await expect(
        service.list('c1', ORG_A, 'ADMIN'),
      ).rejects.toThrow(ConflictException);
    });

    it('logs audit on comment create', async () => {
      const service = new SupportTicketCommentService(prisma, access, audit);
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 't1',
        organizationId: ORG_A,
      });
      prisma.supportTicketComment.create.mockResolvedValue({
        id: 'c1',
        content: 'Looking into it',
        ticketId: 't1',
      });

      await service.create(
        't1',
        ORG_A,
        { content: 'Looking into it' },
        USER_A,
        'ADMIN',
      );

      expect(audit.logSupportTicketComment).toHaveBeenCalled();
    });

    it('logs audit on comment delete', async () => {
      const service = new SupportTicketCommentService(prisma, access, audit);
      prisma.supportTicketComment.findUnique.mockResolvedValue({
        id: 'c1',
        ticketId: 't1',
        content: 'Looking into it',
        isInternal: false,
      });
      prisma.supportTicket.findUnique.mockResolvedValue({
        id: 't1',
        organizationId: ORG_A,
      });
      prisma.supportTicketComment.delete.mockResolvedValue({ id: 'c1' });

      await service.remove('c1', ORG_A, 'ADMIN');

      expect(audit.logSupportTicketComment).toHaveBeenCalledWith(
        'system',
        'c1',
        'SUPPORT_TICKET_COMMENT_DELETED',
        expect.anything(),
        undefined,
      );
    });
  });

  describe('CustomerDocumentService - tenant isolation & private access', () => {
    it('rejects cross-organization document access', async () => {
      const service = new CustomerDocumentService(prisma, access, audit);
      prisma.customerDocument.findUnique.mockResolvedValue({
        id: 'd1',
        organizationId: ORG_B,
      });

      await expect(
        service.get('d1', ORG_A, USER_A, 'ADMIN'),
      ).rejects.toThrow(ConflictException);
    });

    it('blocks non-owner access to private documents', async () => {
      const service = new CustomerDocumentService(prisma, access, audit);
      prisma.customerDocument.findUnique.mockResolvedValue({
        id: 'd1',
        organizationId: ORG_A,
        isPrivate: true,
        uploadedBy: USER_B,
      });

      await expect(
        service.get('d1', ORG_A, USER_A, 'MEMBER'),
      ).rejects.toThrow(ConflictException);
    });

    it('logs audit on document create', async () => {
      const service = new CustomerDocumentService(prisma, access, audit);
      prisma.customerDocument.create.mockResolvedValue({
        id: 'd1',
        fileName: 'contract.pdf',
        organizationId: ORG_A,
      });

      await service.create(
        ORG_A,
        { fileName: 'contract.pdf' },
        USER_A,
        'ADMIN',
      );

      expect(audit.logCustomerDocument).toHaveBeenCalled();
    });
  });

  describe('CustomerHealthScoreService - tenant isolation', () => {
    it('rejects cross-organization health score access', async () => {
      const service = new CustomerHealthScoreService(prisma, access, audit);
      prisma.customerLifecycle.findUnique.mockResolvedValue({
        id: 'l1',
        organizationId: ORG_B,
      });

      await expect(
        service.calculate('l1', ORG_A, { score: 50 }, USER_A),
      ).rejects.toThrow(ConflictException);
    });

    it('logs audit on health score calculate', async () => {
      const service = new CustomerHealthScoreService(prisma, access, audit);
      prisma.customerLifecycle.findUnique.mockResolvedValue({
        id: 'l1',
        organizationId: ORG_A,
      });
      prisma.customerHealthScore.create.mockResolvedValue({
        id: 'h1',
        score: 85,
        level: 'HEALTHY',
        customerLifecycleId: 'l1',
        organizationId: ORG_A,
      });

      await service.calculate('l1', ORG_A, { score: 85 }, USER_A);

      expect(audit.logCustomerHealthScore).toHaveBeenCalled();
    });

    it('logs audit on health score delete', async () => {
      const service = new CustomerHealthScoreService(prisma, access, audit);
      prisma.customerHealthScore.findUnique.mockResolvedValue({
        id: 'h1',
        customerLifecycleId: 'l1',
        score: 85,
        level: 'HEALTHY',
      });
      prisma.customerLifecycle.findUnique.mockResolvedValue({
        id: 'l1',
        organizationId: ORG_A,
      });
      prisma.customerHealthScore.delete.mockResolvedValue({ id: 'h1' });

      await service.remove('h1', ORG_A, USER_A);

      expect(audit.logCustomerHealthScore).toHaveBeenCalledWith(
        USER_A,
        'h1',
        'CUSTOMER_HEALTH_SCORE_DELETED',
        expect.anything(),
        undefined,
      );
    });
  });

  describe('CustomerNotificationService - tenant isolation & user scoping', () => {
    it('rejects cross-organization notification access', async () => {
      const service = new CustomerNotificationService(prisma, access, audit);
      prisma.customerNotification.findUnique.mockResolvedValue({
        id: 'n1',
        organizationId: ORG_B,
        userId: USER_A,
      });

      await expect(
        service.markRead('n1', ORG_A, USER_A),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects notification access for wrong user', async () => {
      const service = new CustomerNotificationService(prisma, access, audit);
      prisma.customerNotification.findUnique.mockResolvedValue({
        id: 'n1',
        organizationId: ORG_A,
        userId: USER_B,
      });

      await expect(
        service.markRead('n1', ORG_A, USER_A),
      ).rejects.toThrow(ConflictException);
    });

    it('logs audit on notification mark read', async () => {
      const service = new CustomerNotificationService(prisma, access, audit);
      prisma.customerNotification.findUnique.mockResolvedValue({
        id: 'n1',
        organizationId: ORG_A,
        userId: USER_A,
        isRead: false,
      });
      prisma.customerNotification.update.mockResolvedValue({
        id: 'n1',
        isRead: true,
      });

      await service.markRead('n1', ORG_A, USER_A);

      expect(audit.logCustomerNotification).toHaveBeenCalledWith(
        USER_A,
        'n1',
        'CUSTOMER_NOTIFICATION_READ',
        expect.anything(),
        expect.anything(),
      );
    });
  });

  describe('CustomerOnboardingService - tenant isolation', () => {
    it('rejects cross-organization onboarding access', async () => {
      const service = new CustomerOnboardingService(prisma, access, audit);
      prisma.customerOnboarding.findUnique.mockResolvedValue({
        id: 'o1',
        organizationId: ORG_B,
      });

      await expect(
        service.remove('o1', ORG_A, USER_A),
      ).rejects.toThrow(ConflictException);
    });

    it('logs audit on onboarding create', async () => {
      const service = new CustomerOnboardingService(prisma, access, audit);
      prisma.customerOnboarding.create.mockResolvedValue({
        id: 'o1',
        userId: USER_A,
        organizationId: ORG_A,
      });

      await service.create(ORG_A, { userId: USER_A }, USER_A);

      expect(audit.logCustomerOnboarding).toHaveBeenCalled();
    });
  });

  describe('CustomerActivityService - tenant isolation', () => {
    it('rejects cross-organization activity access', async () => {
      const service = new CustomerActivityService(prisma, access, audit);
      prisma.customerLifecycle.findUnique.mockResolvedValue({
        id: 'l1',
        organizationId: ORG_B,
      });

      await expect(
        service.list('l1', ORG_A, USER_A),
      ).rejects.toThrow(ConflictException);
    });

    it('logs audit on activity create', async () => {
      const service = new CustomerActivityService(prisma, access, audit);
      prisma.customerLifecycle.findUnique.mockResolvedValue({
        id: 'l1',
        organizationId: ORG_A,
      });
      prisma.customerActivity.create.mockResolvedValue({
        id: 'a1',
        activityType: 'call',
        customerLifecycleId: 'l1',
      });

      await service.create('l1', ORG_A, { activityType: 'call' }, USER_A);

      expect(audit.logCustomerActivity).toHaveBeenCalled();
    });
  });

  describe('CustomerNoteService - tenant isolation', () => {
    it('rejects cross-organization note access', async () => {
      const service = new CustomerNoteService(prisma, access, audit);
      prisma.customerLifecycle.findUnique.mockResolvedValue({
        id: 'l1',
        organizationId: ORG_B,
      });

      await expect(
        service.list('l1', ORG_A, USER_A),
      ).rejects.toThrow(ConflictException);
    });

    it('logs audit on note create', async () => {
      const service = new CustomerNoteService(prisma, access, audit);
      prisma.customerLifecycle.findUnique.mockResolvedValue({
        id: 'l1',
        organizationId: ORG_A,
      });
      prisma.customerNote.create.mockResolvedValue({
        id: 'n1',
        title: 'Follow up',
        customerLifecycleId: 'l1',
      });

      await service.create('l1', ORG_A, { title: 'Follow up' }, USER_A);

      expect(audit.logCustomerNote).toHaveBeenCalled();
    });
  });

  describe('CustomerFollowUpService - tenant isolation', () => {
    it('rejects cross-organization follow-up access', async () => {
      const service = new CustomerFollowUpService(prisma, access, audit);
      prisma.customerLifecycle.findUnique.mockResolvedValue({
        id: 'l1',
        organizationId: ORG_B,
      });

      await expect(
        service.list('l1', ORG_A, USER_A),
      ).rejects.toThrow(ConflictException);
    });

    it('logs audit on follow-up create', async () => {
      const service = new CustomerFollowUpService(prisma, access, audit);
      prisma.customerLifecycle.findUnique.mockResolvedValue({
        id: 'l1',
        organizationId: ORG_A,
      });
      prisma.customerFollowUp.create.mockResolvedValue({
        id: 'f1',
        subject: 'Call customer',
        customerLifecycleId: 'l1',
      });

      await service.create('l1', ORG_A, { subject: 'Call customer' }, USER_A);

      expect(audit.logCustomerFollowUp).toHaveBeenCalled();
    });
  });

  describe('OrganizationProfileService - tenant isolation', () => {
    it('rejects cross-organization profile update (not found for org)', async () => {
      const service = new OrganizationProfileService(prisma, access, audit);
      prisma.organizationProfile.findUnique.mockResolvedValue(null);

      await expect(
        service.update(ORG_A, { businessType: 'FARM' }, USER_A),
      ).rejects.toThrow(NotFoundException);
    });

    it('logs audit on profile update', async () => {
      const service = new OrganizationProfileService(prisma, access, audit);
      prisma.organizationProfile.findUnique.mockResolvedValue({
        organizationId: ORG_A,
        businessType: 'FARM',
        taxId: null,
        phone: null,
        address: null,
        city: null,
        country: null,
      });
      prisma.organizationProfile.update.mockResolvedValue({
        organizationId: ORG_A,
        businessType: 'COOPERATIVE',
      });

      await service.update(ORG_A, { businessType: 'COOPERATIVE' }, USER_A);

      expect(audit.logOrganizationProfile).toHaveBeenCalled();
    });

    it('logs audit on profile delete', async () => {
      const service = new OrganizationProfileService(prisma, access, audit);
      prisma.organizationProfile.findUnique.mockResolvedValue({
        organizationId: ORG_A,
        businessType: 'FARM',
        taxId: null,
        status: 'ACTIVE',
      });
      prisma.organizationProfile.delete.mockResolvedValue({
        organizationId: ORG_A,
      });

      await service.remove(ORG_A, USER_A);

      expect(audit.logOrganizationProfile).toHaveBeenCalledWith(
        USER_A,
        ORG_A,
        'ORGANIZATION_PROFILE_DELETED',
        expect.anything(),
        undefined,
      );
    });
  });
});
