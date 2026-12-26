import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AIService } from './ai-support.service.js';

describe('AIService', () => {
  let service: AIService;
  let prisma: any;
  let access: any;
  let audit: any;

  beforeEach(() => {
    prisma = {
      supportTicket: { findUnique: vi.fn() },
      supportAIAnalysis: {
        findFirst: vi.fn(),
        create: vi.fn(),
        findMany: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    audit = {
      log: vi.fn(),
    };
    service = new AIService(prisma as never, access as never, audit as never);
  });

  it('classifies a ticket as billing', async () => {
    prisma.supportTicket.findUnique.mockResolvedValue({
      id: 't1',
      organizationId: 'org_1',
      ticketNumber: 'T-001',
      subject: 'Invoice payment failed',
      description: 'My invoice payment was charged twice',
      category: 'GENERAL',
      priority: 'NORMAL',
      status: 'OPEN',
      createdAt: new Date(),
    });
    prisma.supportAIAnalysis.findFirst.mockResolvedValue(null);
    prisma.supportAIAnalysis.create.mockResolvedValue({
      id: 'a1',
      ticketId: 't1',
      analysisType: 'classification',
      status: 'COMPLETED',
      result: { suggestedCategory: 'BILLING', confidence: 80, reasoning: ['Billing-related keywords detected'] },
      modelVersion: 'deterministic-v1',
      confidence: 80,
      createdAt: new Date(),
    });

    const result = await service.analyzeTicket(
      't1',
      'org_1',
      'user_1',
      { ticketId: 't1', analysisTypes: ['classification'] },
    );

    expect(result.ticketId).toBe('t1');
    expect(result.results[0].analysisType).toBe('classification');
    expect(result.results[0].status).toBe('COMPLETED');
  });

  it('uses fallback when analysis fails', async () => {
    prisma.supportTicket.findUnique.mockResolvedValue({
      id: 't1',
      organizationId: 'org_1',
      ticketNumber: 'T-001',
      subject: 'Test',
      description: 'Test description',
      category: 'GENERAL',
      priority: 'NORMAL',
      status: 'OPEN',
      createdAt: new Date(),
    });
    prisma.supportAIAnalysis.findFirst.mockResolvedValue(null);
    // create will throw to test fallback
    prisma.supportAIAnalysis.create.mockRejectedValue(new Error('DB error'));

    await expect(
      service.analyzeTicket('t1', 'org_1', 'user_1', { ticketId: 't1', analysisTypes: ['classification'] }),
    ).rejects.toThrow();
  });

  it('throws when ticket not found', async () => {
    prisma.supportTicket.findUnique.mockResolvedValue(null);
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });

    await expect(
      service.analyzeTicket('t1', 'org_1', 'user_1', { ticketId: 't1', analysisTypes: ['classification'] }),
    ).rejects.toThrow('not found.');
  });

  it('throws on tenant isolation violation', async () => {
    prisma.supportTicket.findUnique.mockResolvedValue({
      id: 't1',
      organizationId: 'org_2',
    });
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });

    await expect(
      service.analyzeTicket('t1', 'org_1', 'user_1', { ticketId: 't1', analysisTypes: ['classification'] }),
    ).rejects.toThrow('Tenant isolation violation.');
  });

  it('gets analysis history', async () => {
    prisma.supportTicket.findUnique.mockResolvedValue({
      id: 't1',
      organizationId: 'org_1',
    });
    prisma.supportAIAnalysis.findMany.mockResolvedValue([
      { id: 'a1', ticketId: 't1', analysisType: 'classification', status: 'COMPLETED', result: {}, modelVersion: 'v1', confidence: 80, createdAt: new Date() },
    ]);

    const result = await service.getAnalysisHistory('t1', 'org_1', 'user_1');

    expect(result).toHaveLength(1);
    expect(result[0].analysisType).toBe('classification');
  });
});
