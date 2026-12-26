import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SupportTicketCommentService } from './support-ticket-comment.service.js';

describe('SupportTicketCommentService', () => {
  let service: SupportTicketCommentService;
  let prisma: {
    supportTicket: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    supportTicketComment: {
      findMany: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };
  let access: {
    requireMembership: ReturnType<typeof vi.fn>;
  };
  let audit: {
    logSupportTicketComment: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      supportTicket: {
        findUnique: vi.fn(),
      },
      supportTicketComment: {
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    audit = {
      logSupportTicketComment: vi.fn(),
    };
    service = new SupportTicketCommentService(prisma as never, access as never, audit as never);
  });

  it('creates a comment', async () => {
    prisma.supportTicket.findUnique.mockResolvedValue({
      id: 't1',
      organizationId: 'org_1',
    });
    prisma.supportTicketComment.create.mockResolvedValue({
      id: 'c1',
      content: 'Looking into it',
      ticketId: 't1',
    });
    const result = await service.create(
      't1',
      'org_1',
      { content: 'Looking into it' },
      'user_1',
      'ADMIN',
    );
    expect(result.content).toBe('Looking into it');
    expect(prisma.supportTicketComment.create).toHaveBeenCalledWith({
      data: { content: 'Looking into it', ticketId: 't1', authorId: 'user_1' },
    });
  });

  it('throws when ticket not found', async () => {
    prisma.supportTicket.findUnique.mockResolvedValue(null);
    await expect(
      service.list('t1', 'org_1'),
    ).rejects.toThrow('not found.');
  });
});
