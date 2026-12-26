import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerSegmentationService } from './customer-segmentation.service.js';

describe('CustomerSegmentationService', () => {
  let service: CustomerSegmentationService;
  let prisma: any;
  let access: any;
  let audit: any;

  beforeEach(() => {
    prisma = {
      customerSegment: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        count: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      customerSegmentMembership: {
        findMany: vi.fn(),
        deleteMany: vi.fn(),
        createMany: vi.fn(),
      },
      customerLifecycle: {
        findMany: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    audit = {
      log: vi.fn(),
    };
    service = new CustomerSegmentationService(prisma as never, access as never, audit as never);
  });

  it('creates a segment', async () => {
    prisma.customerSegment.create.mockResolvedValue({
      id: 's1',
      organizationId: 'org_1',
      name: 'VIP Customers',
      segmentType: 'DYNAMIC',
      rules: [],
      isActive: true,
      createdBy: 'user_1',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.createSegment(
      'org_1',
      'user_1',
      { name: 'VIP Customers', segmentType: 'DYNAMIC', rules: [] },
    );

    expect(result.id).toBe('s1');
    expect(prisma.customerSegment.create).toHaveBeenCalledWith({
      data: {
        organizationId: 'org_1',
        name: 'VIP Customers',
        description: null,
        segmentType: 'DYNAMIC',
        rules: [],
        isActive: true,
        createdBy: 'user_1',
      },
    });
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('lists segments with pagination', async () => {
    prisma.customerSegment.findMany.mockResolvedValue([
      { id: 's1', organizationId: 'org_1', name: 'VIP', segmentType: 'DYNAMIC', rules: {}, isActive: true, createdBy: 'u1', createdAt: new Date(), updatedAt: new Date(), _count: { memberships: 5 } },
    ]);
    prisma.customerSegment.count.mockResolvedValue(1);

    const result = await service.listSegments('org_1', 'user_1', { take: 10, skip: 0 });

    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(result.items[0].memberCount).toBe(5);
  });

  it('throws on tenant isolation violation', async () => {
    prisma.customerSegment.findUnique.mockResolvedValue({
      id: 's1',
      organizationId: 'org_2',
      name: 'VIP',
    });

    await expect(
      service.getSegment('s1', 'org_1', 'user_1'),
    ).rejects.toThrow('Tenant isolation violation.');
  });

  it('evaluates segment membership', async () => {
    prisma.customerSegment.findUnique.mockResolvedValue({
      id: 's1',
      organizationId: 'org_1',
      name: 'Active Customers',
      segmentType: 'STATIC',
      rules: [{ field: 'stage', operator: 'EQUALS', value: 'ACTIVE' }],
    });
    prisma.customerLifecycle.findMany.mockResolvedValue([
      { id: 'l1', organizationId: 'org_1', stage: 'ACTIVE', customerHealthScore: [{ score: 85 }] },
      { id: 'l2', organizationId: 'org_1', stage: 'LEAD', customerHealthScore: [{ score: 30 }] },
    ]);
    prisma.customerSegmentMembership.findMany.mockResolvedValue([]);

    const result = await service.evaluateSegmentMembership('s1', 'org_1', 'user_1');

    expect(result.memberCount).toBe(1);
    expect(result.members[0].customerLifecycleId).toBe('l1');
  });

  it('throws when segment not found', async () => {
    prisma.customerSegment.findUnique.mockResolvedValue(null);

    await expect(
      service.getSegment('s1', 'org_1', 'user_1'),
    ).rejects.toThrow('not found.');
  });
});
