import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerNotificationService } from './customer-notification.service.js';

describe('CustomerNotificationService', () => {
  let service: CustomerNotificationService;
  let prisma: {
    customerNotification: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };
  let access: {
    requireMembership: ReturnType<typeof vi.fn>;
  };
  let audit: {
    logCustomerNotification: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      customerNotification: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
        delete: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'u1' }),
    };
    audit = {
      logCustomerNotification: vi.fn(),
    };
    service = new CustomerNotificationService(prisma as never, access as never, audit as never);
  });

  it('lists notifications for a user', async () => {
    prisma.customerNotification.findMany.mockResolvedValue([{ id: 'n1' }]);
    const result = await service.list('u1', 'org_1');
    expect(result).toEqual([{ id: 'n1' }]);
    expect(prisma.customerNotification.findMany).toHaveBeenCalledWith({
      where: { userId: 'u1', organizationId: 'org_1' },
      orderBy: { createdAt: 'desc' },
    });
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'u1');
  });

  it('marks a notification as read', async () => {
    prisma.customerNotification.findUnique.mockResolvedValue({
      id: 'n1',
      organizationId: 'org_1',
      userId: 'u1',
    });
    prisma.customerNotification.update.mockResolvedValue({
      id: 'n1',
      isRead: true,
    });
    const result = await service.markRead('n1', 'org_1', 'u1');
    expect(result.isRead).toBe(true);
    expect(prisma.customerNotification.update).toHaveBeenCalledWith({
      where: { id: 'n1' },
      data: { isRead: true, readAt: expect.any(Date) },
    });
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'u1');
  });

  it('throws on tenant isolation violation', async () => {
    prisma.customerNotification.findUnique.mockResolvedValue({
      id: 'n1',
      organizationId: 'org_2',
      userId: 'u1',
    });
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'u1' });
    await expect(service.markRead('n1', 'org_1', 'u1')).rejects.toThrow(
      'Tenant isolation violation.',
    );
  });
});
