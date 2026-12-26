import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerNoteService } from './customer-note.service.js';

describe('CustomerNoteService', () => {
  let service: CustomerNoteService;
  let prisma: {
    customerLifecycle: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    customerNote: {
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
    logCustomerNote: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      customerLifecycle: {
        findUnique: vi.fn(),
      },
      customerNote: {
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
      logCustomerNote: vi.fn(),
    };
    service = new CustomerNoteService(prisma as never, access as never, audit as never);
  });

  it('creates a note', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_1',
    });
    prisma.customerNote.create.mockResolvedValue({
      id: 'n1',
      title: 'Follow up',
      customerLifecycleId: 'l1',
    });
    const result = await service.create('l1', 'org_1', { title: 'Follow up' }, 'user_1');
    expect(result.title).toBe('Follow up');
    expect(prisma.customerNote.create).toHaveBeenCalledWith({
      data: { title: 'Follow up', customerLifecycleId: 'l1', organizationId: 'org_1', createdBy: 'user_1' },
    });
  });

  it('throws when lifecycle not found', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue(null);
    await expect(service.list('l1', 'org_1', 'user_1')).rejects.toThrow('not found.');
  });
});
