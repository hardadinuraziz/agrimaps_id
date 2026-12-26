import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Customer360Service } from './customer-360.service.js';

describe('Customer360Service', () => {
  let service: Customer360Service;
  let prisma: any;
  let access: any;
  let audit: any;

  beforeEach(() => {
    prisma = {
      customerLifecycle: { findUnique: vi.fn(), findMany: vi.fn(), count: vi.fn() },
      customerActivity: { findMany: vi.fn() },
      customerNote: { findMany: vi.fn() },
      customerFollowUp: { findMany: vi.fn() },
      supportTicket: { findMany: vi.fn() },
      customerOnboarding: { findFirst: vi.fn() },
      customerHealthScore: { findMany: vi.fn() },
      customerDocument: { findMany: vi.fn() },
      subscription: { findFirst: vi.fn() },
      invoice: { findMany: vi.fn() },
      customerEngagementEvent: { findMany: vi.fn() },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    audit = {
      logLifecycleChange: vi.fn(),
    };
    service = new Customer360Service(prisma as never, access as never, audit as never);
  });

  it('returns customer 360 data with tenant isolation', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_1',
      customerId: 'c1',
      stage: 'ACTIVE',
      classification: 'COMMERCIAL',
      industry: 'Agriculture',
      source: 'WEBSITE',
      accountManagerId: 'am1',
      estimatedValueMinor: 5000000,
      currency: 'IDR',
      expectedCloseDate: null,
      createdAt: new Date('2026-01-01'),
      updatedAt: new Date('2026-01-02'),
    });
    prisma.customerActivity.findMany.mockResolvedValue([]);
    prisma.customerNote.findMany.mockResolvedValue([]);
    prisma.customerFollowUp.findMany.mockResolvedValue([]);
    prisma.supportTicket.findMany.mockResolvedValue([]);
    prisma.customerOnboarding.findFirst.mockResolvedValue(null);
    prisma.customerHealthScore.findMany.mockResolvedValue([]);
    prisma.customerDocument.findMany.mockResolvedValue([]);
    prisma.subscription.findFirst.mockResolvedValue(null);
    prisma.invoice.findMany.mockResolvedValue([]);
    prisma.customerEngagementEvent.findMany.mockResolvedValue([]);

    const result = await service.getCustomer360(
      'l1',
      'org_1',
      'user_1',
      { take: 20, skip: 0 },
    );

    expect(result.customerLifecycle.id).toBe('l1');
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('throws when lifecycle not found', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue(null);
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });

    await expect(
      service.getCustomer360('l1', 'org_1', 'user_1', {}),
    ).rejects.toThrow('not found.');
  });

  it('throws on tenant isolation violation', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_2',
    });
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });

    await expect(
      service.getCustomer360('l1', 'org_1', 'user_1', {}),
    ).rejects.toThrow('Tenant isolation violation.');
  });

  it('filters private notes for non-admin users', async () => {
    prisma.customerLifecycle.findUnique.mockResolvedValue({
      id: 'l1',
      organizationId: 'org_1',
    });
    prisma.customerActivity.findMany.mockResolvedValue([]);
    prisma.customerNote.findMany.mockResolvedValue([
      { id: 'n1', title: 'Public', content: 'pub', isPrivate: false, createdBy: 'u1', createdAt: new Date() },
      { id: 'n2', title: 'Private', content: 'priv', isPrivate: true, createdBy: 'u1', createdAt: new Date() },
    ]);
    prisma.customerFollowUp.findMany.mockResolvedValue([]);
    prisma.supportTicket.findMany.mockResolvedValue([]);
    prisma.customerOnboarding.findFirst.mockResolvedValue(null);
    prisma.customerHealthScore.findMany.mockResolvedValue([]);
    prisma.customerDocument.findMany.mockResolvedValue([]);
    prisma.subscription.findFirst.mockResolvedValue(null);
    prisma.invoice.findMany.mockResolvedValue([]);
    prisma.customerEngagementEvent.findMany.mockResolvedValue([]);
    access.requireMembership.mockResolvedValue({ role: 'MEMBER', userId: 'user_1' });

    const result = await service.getCustomer360(
      'l1',
      'org_1',
      'user_1',
      { take: 20, skip: 0 },
    );

    expect(result.notes).toHaveLength(1);
    expect(result.notes[0].title).toBe('Public');
  });

  it('lists customer 360 summaries with pagination', async () => {
    prisma.customerLifecycle.findMany.mockResolvedValue([
      { id: 'l1', organizationId: 'org_1', stage: 'ACTIVE', customerId: 'c1', classification: 'COMMERCIAL', industry: null, source: null, accountManagerId: null, estimatedValueMinor: null, currency: 'IDR', expectedCloseDate: null, createdAt: new Date(), updatedAt: new Date() },
    ]);
    prisma.customerLifecycle.count.mockResolvedValue(1);
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });

    const result = await service.listCustomer360Summaries(
      'org_1',
      'user_1',
      { take: 10, skip: 0 },
    );

    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(result.items[0].canViewPrivate).toBe(true);
  });
});
