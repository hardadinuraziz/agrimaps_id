import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerOnboardingService } from './customer-onboarding.service.js';

describe('CustomerOnboardingService', () => {
  let service: CustomerOnboardingService;
  let prisma: {
    customerOnboarding: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };
  let access: {
    requireMembership: ReturnType<typeof vi.fn>;
  };
  let audit: {
    logCustomerOnboarding: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      customerOnboarding: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    audit = {
      logCustomerOnboarding: vi.fn(),
    };
    service = new CustomerOnboardingService(prisma as never, access as never, audit as never);
  });

  it('creates an onboarding record', async () => {
    prisma.customerOnboarding.create.mockResolvedValue({
      id: 'o1',
      userId: 'u1',
      organizationId: 'org_1',
    });
    const result = await service.create('org_1', { userId: 'u1' }, 'user_1');
    expect(prisma.customerOnboarding.create).toHaveBeenCalledWith({
      data: { userId: 'u1', organizationId: 'org_1', createdBy: 'user_1' },
    });
    expect(result).toEqual({ id: 'o1', userId: 'u1', organizationId: 'org_1' });
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('updates step and marks completed after 5 steps', async () => {
    prisma.customerOnboarding.findUnique.mockResolvedValue({
      id: 'o1',
      organizationId: 'org_1',
      completedSteps: [],
      status: 'IN_PROGRESS',
      completedAt: null,
    });
    prisma.customerOnboarding.update.mockResolvedValue({
      id: 'o1',
      status: 'COMPLETED',
    });
    const result = await service.updateStep('o1', 'org_1', 5, ['step1','step2','step3','step4','step5'], 'user_1');
    expect(prisma.customerOnboarding.update).toHaveBeenCalledWith({
      where: { id: 'o1' },
      data: expect.objectContaining({
        currentStep: 5,
        completedSteps: ['step1','step2','step3','step4','step5'],
        status: 'COMPLETED',
        completedAt: expect.any(Date),
        updatedBy: 'user_1',
      }),
    });
    expect(result.status).toBe('COMPLETED');
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('throws on tenant isolation violation', async () => {
    prisma.customerOnboarding.findUnique.mockResolvedValue({
      id: 'o1',
      organizationId: 'org_2',
    });
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });
    await expect(service.remove('o1', 'org_1', 'user_1')).rejects.toThrow(
      'Tenant isolation violation.',
    );
  });
});
