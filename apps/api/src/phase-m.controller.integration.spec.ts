import { vi } from 'vitest';
import { CustomerLifecycleController } from './customers/customer-lifecycle.controller.js';
import { CustomerLifecycleService } from './customers/customer-lifecycle.service.js';
import { CustomerLifecycleStageDto } from './customers/customer-lifecycle.dto.js';
import { SupportTicketController } from './support/support-ticket.controller.js';
import { SupportTicketService } from './support/support-ticket.service.js';
import { SupportTicketCategoryDto } from './support/support-ticket.dto.js';
import { CustomerDocumentController } from './documents/customer-document.controller.js';
import { CustomerDocumentService } from './documents/customer-document.service.js';
import { CustomerOnboardingController } from './onboarding/customer-onboarding.controller.js';
import { CustomerOnboardingService } from './onboarding/customer-onboarding.service.js';
import { CustomerHealthScoreController } from './customer-success/customer-health-score.controller.js';
import { CustomerHealthScoreService } from './customer-success/customer-health-score.service.js';
import { CustomerNotificationController } from './notifications/customer-notification.controller.js';
import { CustomerNotificationService } from './notifications/customer-notification.service.js';
import { OrganizationProfileController } from './organizations/profile/organization-profile.controller.js';
import { OrganizationProfileService } from './organizations/profile/organization-profile.service.js';
import { CustomerActivityController } from './customers/activities/customer-activity.controller.js';
import { CustomerActivityService } from './customers/activities/customer-activity.service.js';
import { CustomerActivityTypeDto } from './customers/activities/customer-activity.dto.js';
import { CustomerNoteController } from './customers/notes/customer-note.controller.js';
import { CustomerNoteService } from './customers/notes/customer-note.service.js';
import { CustomerFollowUpController } from './customers/follow-ups/customer-follow-up.controller.js';
import { CustomerFollowUpService } from './customers/follow-ups/customer-follow-up.service.js';

function mockRequest(userOverrides: Record<string, any> = {}): any {
  return { user: { sub: 'user_1', email: 'user@test.com', role: 'ADMIN', ...userOverrides } };
}

describe('Phase M - Controller Integration Tests', () => {
  describe('CustomerLifecycleController', () => {
    let controller: CustomerLifecycleController;
    let service: CustomerLifecycleService;

    beforeEach(() => {
      service = {
        list: vi.fn(),
        get: vi.fn(),
        create: vi.fn(),
        updateStage: vi.fn(),
        advanceStage: vi.fn(),
        remove: vi.fn(),
      } as unknown as CustomerLifecycleService;
      controller = new CustomerLifecycleController(service);
    });

    it('lists lifecycles', async () => {
      (service.list as any).mockResolvedValue([{ id: 'l1' }]);
      const result = await controller.list(mockRequest());
      expect(result).toEqual([{ id: 'l1' }]);
      expect(service.list).toHaveBeenCalledWith('user_1', 'user_1');
    });

    it('creates a lifecycle', async () => {
      (service.create as any).mockResolvedValue({ id: 'l1', stage: 'LEAD' });
      const result = await controller.create({ stage: 'LEAD' as CustomerLifecycleStageDto }, mockRequest());
      expect(result).toEqual({ id: 'l1', stage: 'LEAD' });
      expect(service.create).toHaveBeenCalledWith('user_1', { stage: 'LEAD' }, 'user_1');
    });

    it('updates stage', async () => {
      (service.updateStage as any).mockResolvedValue({ id: 'l1', stage: 'PROSPECT' });
      const result = await controller.updateStage('l1', { stage: 'PROSPECT' as CustomerLifecycleStageDto }, mockRequest());
      expect(result).toEqual({ id: 'l1', stage: 'PROSPECT' });
      expect(service.updateStage).toHaveBeenCalledWith('l1', 'user_1', 'PROSPECT', 'user_1');
    });

    it('advances stage', async () => {
      (service.advanceStage as any).mockResolvedValue({ id: 'l1', stage: 'PROSPECT' });
      const result = await controller.advanceStage('l1', mockRequest());
      expect(result).toEqual({ id: 'l1', stage: 'PROSPECT' });
      expect(service.advanceStage).toHaveBeenCalledWith('l1', 'user_1', 'user_1');
    });

    it('removes a lifecycle', async () => {
      (service.remove as any).mockResolvedValue({ id: 'l1' });
      const result = await controller.remove('l1', mockRequest());
      expect(result).toEqual({ id: 'l1' });
      expect(service.remove).toHaveBeenCalledWith('l1', 'user_1', 'user_1');
    });
  });

  describe('SupportTicketController', () => {
    let controller: SupportTicketController;
    let service: SupportTicketService;

    beforeEach(() => {
      service = {
        list: vi.fn(),
        get: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        remove: vi.fn(),
        assignTicket: vi.fn(),
        resolveTicket: vi.fn(),
        closeTicket: vi.fn(),
      } as unknown as SupportTicketService;
      controller = new SupportTicketController(service);
    });

    it('creates a ticket', async () => {
      (service.create as any).mockResolvedValue({ id: 't1', subject: 'Login issue' });
      const result = await controller.create({ subject: 'Login issue', description: 'Cannot log in', category: 'TECHNICAL' as SupportTicketCategoryDto }, mockRequest());
      expect(result).toEqual({ id: 't1', subject: 'Login issue' });
      expect(service.create).toHaveBeenCalledWith('user_1', { subject: 'Login issue', description: 'Cannot log in', category: 'TECHNICAL' }, 'user_1');
    });

    it('resolves a ticket', async () => {
      (service.resolveTicket as any).mockResolvedValue({ id: 't1', status: 'RESOLVED' });
      const result = await controller.resolve('t1', mockRequest());
      expect(result).toEqual({ id: 't1', status: 'RESOLVED' });
      expect(service.resolveTicket).toHaveBeenCalledWith('t1', 'user_1', 'user_1');
    });
  });

  describe('CustomerDocumentController', () => {
    let controller: CustomerDocumentController;
    let service: CustomerDocumentService;

    beforeEach(() => {
      service = {
        list: vi.fn(),
        get: vi.fn(),
        create: vi.fn(),
        download: vi.fn(),
        remove: vi.fn(),
      } as unknown as CustomerDocumentService;
      controller = new CustomerDocumentController(service);
    });

    it('creates a document', async () => {
      (service.create as any).mockResolvedValue({ id: 'd1', fileName: 'contract.pdf' });
      const result = await controller.create({ fileName: 'contract.pdf' }, mockRequest());
      expect(result).toEqual({ id: 'd1', fileName: 'contract.pdf' });
      expect(service.create).toHaveBeenCalledWith('user_1', { fileName: 'contract.pdf' }, 'user_1', 'ADMIN');
    });
  });

  describe('CustomerOnboardingController', () => {
    let controller: CustomerOnboardingController;
    let service: CustomerOnboardingService;

    beforeEach(() => {
      service = {
        list: vi.fn(),
        get: vi.fn(),
        create: vi.fn(),
        updateStep: vi.fn(),
        remove: vi.fn(),
      } as unknown as CustomerOnboardingService;
      controller = new CustomerOnboardingController(service);
    });

    it('creates an onboarding record', async () => {
      (service.create as any).mockResolvedValue({ id: 'o1', userId: 'u1' });
      const result = await controller.create({ customerLifecycleId: 'u1' }, mockRequest());
      expect(result).toEqual({ id: 'o1', userId: 'u1' });
      expect(service.create).toHaveBeenCalledWith('user_1', { customerLifecycleId: 'u1' }, 'user_1');
    });

    it('updates step', async () => {
      (service.updateStep as any).mockResolvedValue({ id: 'o1', status: 'COMPLETED' });
      const result = await controller.updateStep('o1', { currentStep: 5, completedSteps: [] }, mockRequest());
      expect(result).toEqual({ id: 'o1', status: 'COMPLETED' });
      expect(service.updateStep).toHaveBeenCalledWith('o1', 'user_1', 5, [], 'user_1');
    });
  });

  describe('CustomerHealthScoreController', () => {
    let controller: CustomerHealthScoreController;
    let service: CustomerHealthScoreService;

    beforeEach(() => {
      service = {
        list: vi.fn(),
        get: vi.fn(),
        calculate: vi.fn(),
        remove: vi.fn(),
      } as unknown as CustomerHealthScoreService;
      controller = new CustomerHealthScoreController(service);
    });

    it('calculates health score', async () => {
      (service.calculate as any).mockResolvedValue({ id: 'h1', score: 85, level: 'HEALTHY' });
      const result = await controller.calculate('l1', { score: 85 }, mockRequest());
      expect(result).toEqual({ id: 'h1', score: 85, level: 'HEALTHY' });
      expect(service.calculate).toHaveBeenCalledWith('l1', 'user_1', { score: 85 }, 'user_1');
    });
  });

  describe('CustomerNotificationController', () => {
    let controller: CustomerNotificationController;
    let service: CustomerNotificationService;

    beforeEach(() => {
      service = {
        list: vi.fn(),
        get: vi.fn(),
        create: vi.fn(),
        markRead: vi.fn(),
        markAllRead: vi.fn(),
        remove: vi.fn(),
      } as unknown as CustomerNotificationService;
      controller = new CustomerNotificationController(service);
    });

    it('marks notification as read', async () => {
      (service.markRead as any).mockResolvedValue({ id: 'n1', isRead: true });
      const result = await controller.markRead('n1', mockRequest());
      expect(result).toEqual({ id: 'n1', isRead: true });
      expect(service.markRead).toHaveBeenCalledWith('n1', 'user_1', 'user_1');
    });
  });

  describe('OrganizationProfileController', () => {
    let controller: OrganizationProfileController;
    let service: OrganizationProfileService;

    beforeEach(() => {
      service = {
        getOrCreate: vi.fn(),
        update: vi.fn(),
        remove: vi.fn(),
      } as unknown as OrganizationProfileService;
      controller = new OrganizationProfileController(service);
    });

    it('gets organization profile', async () => {
      (service.getOrCreate as any).mockResolvedValue({ organizationId: 'org_1', businessType: 'FARM' });
      const result = await controller.get(mockRequest());
      expect(result).toEqual({ organizationId: 'org_1', businessType: 'FARM' });
      expect(service.getOrCreate).toHaveBeenCalledWith('user_1', 'user_1');
    });
  });

  describe('CustomerActivityController', () => {
    let controller: CustomerActivityController;
    let service: CustomerActivityService;

    beforeEach(() => {
      service = {
        list: vi.fn(),
        get: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        remove: vi.fn(),
      } as unknown as CustomerActivityService;
      controller = new CustomerActivityController(service);
    });

    it('creates an activity', async () => {
      (service.create as any).mockResolvedValue({ id: 'a1', activityType: 'call' });
      const result = await controller.create('l1', { activityType: 'call' as CustomerActivityTypeDto, subject: 'Call customer' }, mockRequest());
      expect(result).toEqual({ id: 'a1', activityType: 'call' });
      expect(service.create).toHaveBeenCalledWith('l1', 'user_1', { activityType: 'call', subject: 'Call customer' }, 'user_1');
    });
  });

  describe('CustomerNoteController', () => {
    let controller: CustomerNoteController;
    let service: CustomerNoteService;

    beforeEach(() => {
      service = {
        list: vi.fn(),
        get: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        remove: vi.fn(),
      } as unknown as CustomerNoteService;
      controller = new CustomerNoteController(service);
    });

    it('creates a note', async () => {
      (service.create as any).mockResolvedValue({ id: 'n1', title: 'Follow up' });
      const result = await controller.create('l1', { content: 'Follow up' }, mockRequest());
      expect(result).toEqual({ id: 'n1', title: 'Follow up' });
      expect(service.create).toHaveBeenCalledWith('l1', 'user_1', { content: 'Follow up' }, 'user_1');
    });
  });

  describe('CustomerFollowUpController', () => {
    let controller: CustomerFollowUpController;
    let service: CustomerFollowUpService;

    beforeEach(() => {
      service = {
        list: vi.fn(),
        get: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        remove: vi.fn(),
      } as unknown as CustomerFollowUpService;
      controller = new CustomerFollowUpController(service);
    });

    it('creates a follow-up', async () => {
      (service.create as any).mockResolvedValue({ id: 'f1', subject: 'Call customer' });
      const result = await controller.create('l1', { title: 'Call customer' }, mockRequest());
      expect(result).toEqual({ id: 'f1', subject: 'Call customer' });
      expect(service.create).toHaveBeenCalledWith('l1', 'user_1', { title: 'Call customer' }, 'user_1');
    });
  });
});
