import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SupportTicketService } from './support-ticket.service.js';

describe('SupportTicketService', () => {
  let service: SupportTicketService;
  let prisma: {
    supportTicket: {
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
    logSupportTicket: ReturnType<typeof vi.fn>;
  };
  let subscription: {
    getSubscription: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      supportTicket: {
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
      logSupportTicket: vi.fn(),
    };
    subscription = {
      getSubscription: vi.fn().mockResolvedValue(null),
    };
    service = new SupportTicketService(prisma as never, access as never, audit as never, subscription as never);
  });

  it('lists tickets for an organization', async () => {
    prisma.supportTicket.findMany.mockResolvedValue([{ id: 't1' }]);
    const result = await service.list('org_1', 'user_1');
    expect(result).toEqual([{ id: 't1' }]);
    expect(prisma.supportTicket.findMany).toHaveBeenCalledWith({
      where: { organizationId: 'org_1' },
      orderBy: { updatedAt: 'desc' },
    });
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('creates a ticket', async () => {
    prisma.supportTicket.create.mockResolvedValue({
      id: 't1',
      subject: 'Login issue',
      organizationId: 'org_1',
    });
    const result = await service.create('org_1', { subject: 'Login issue' }, 'user_1');
    expect(prisma.supportTicket.create).toHaveBeenCalledWith({
      data: { subject: 'Login issue', organizationId: 'org_1', createdBy: 'user_1' },
    });
    expect(result).toEqual({ id: 't1', subject: 'Login issue', organizationId: 'org_1' });
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('resolves a ticket', async () => {
    prisma.supportTicket.findUnique.mockResolvedValue({
      id: 't1',
      organizationId: 'org_1',
    });
    prisma.supportTicket.update.mockResolvedValue({
      id: 't1',
      status: 'RESOLVED',
      resolvedAt: new Date(),
    });
    const result = await service.resolveTicket('t1', 'org_1', 'user_1');
    expect(result.status).toBe('RESOLVED');
    expect(prisma.supportTicket.update).toHaveBeenCalledWith({
      where: { id: 't1' },
      data: {
        status: 'RESOLVED',
        resolvedAt: expect.any(Date),
        updatedBy: 'user_1',
      },
    });
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('throws when ticket not found', async () => {
    prisma.supportTicket.findUnique.mockResolvedValue(null);
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });
    await expect(service.get('t1', 'org_1', 'user_1')).rejects.toThrow('not found.');
  });
});
