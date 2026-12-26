import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerDocumentService } from './customer-document.service.js';

describe('CustomerDocumentService', () => {
  let service: CustomerDocumentService;
  let prisma: {
    customerDocument: {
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
    logCustomerDocument: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      customerDocument: {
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
      logCustomerDocument: vi.fn(),
    };
    service = new CustomerDocumentService(prisma as never, access as never, audit as never);
  });

  it('lists documents', async () => {
    prisma.customerDocument.findMany.mockResolvedValue([{ id: 'd1' }]);
    const result = await service.list(null, 'org_1', 'user_1', 'ADMIN');
    expect(result).toEqual([{ id: 'd1' }]);
    expect(prisma.customerDocument.findMany).toHaveBeenCalledWith({
      where: { organizationId: 'org_1' },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('creates a document', async () => {
    prisma.customerDocument.create.mockResolvedValue({
      id: 'd1',
      fileName: 'contract.pdf',
      organizationId: 'org_1',
    });
    const result = await service.create('org_1', { fileName: 'contract.pdf' }, 'user_1', 'ADMIN');
    expect(result.fileName).toBe('contract.pdf');
    expect(prisma.customerDocument.create).toHaveBeenCalledWith({
      data: { fileName: 'contract.pdf', organizationId: 'org_1', uploadedBy: 'user_1' },
    });
  });

  it('marks a document as downloaded', async () => {
    prisma.customerDocument.findUnique.mockResolvedValue({
      id: 'd1',
      organizationId: 'org_1',
    });
    prisma.customerDocument.update.mockResolvedValue({
      id: 'd1',
      downloadedAt: new Date(),
      downloadedBy: 'user_1',
    });
    const result = await service.download('d1', 'org_1', 'user_1', 'ADMIN');
    expect(result.downloadedBy).toBe('user_1');
  });

  it('throws when document not found', async () => {
    prisma.customerDocument.findUnique.mockResolvedValue(null);
    await expect(service.get('d1', 'org_1', 'user_1', 'ADMIN')).rejects.toThrow('not found.');
  });
});
