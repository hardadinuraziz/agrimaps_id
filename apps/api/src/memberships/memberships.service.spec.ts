import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MembershipsService } from './memberships.service.js';

describe('MembershipsService', () => {
  let service: MembershipsService;
  let prisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    membership: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      upsert: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };
  let access: {
    requireMembership: ReturnType<typeof vi.fn>;
    requireRole: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: 'user_2' }),
      },
      membership: {
        findMany: vi.fn(),
        findUnique: vi.fn().mockResolvedValue(null),
        upsert: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user-1' }),
      requireRole: vi.fn().mockResolvedValue({ role: 'OWNER', userId: 'owner-1' }),
    };
    service = new MembershipsService(prisma as never, access as never);
  });

  it('requires organization membership before listing members', async () => {
    prisma.membership.findMany.mockResolvedValue([]);

    await service.listMemberships('org_1', 'user_1');

    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
    expect(prisma.membership.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { organizationId: 'org_1' } }),
    );
  });

  it('allows the owner to assign an admin membership', async () => {
    prisma.membership.upsert.mockResolvedValue({ organizationId: 'org_1', role: 'ADMIN' });

    await service.createMembership({
      organizationId: 'org_1',
      requesterId: 'owner-1',
      userId: 'user_2',
      role: 'ADMIN',
    });

    expect(prisma.membership.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId_userId: { organizationId: 'org_1', userId: 'user_2' } },
      }),
    );
  });

  it('prevents admins from assigning admin roles', async () => {
    access.requireRole.mockResolvedValue({ role: 'ADMIN', userId: 'admin-1' });

    await expect(
      service.createMembership({
        organizationId: 'org_1',
        requesterId: 'admin-1',
        userId: 'user_2',
        role: 'ADMIN',
      }),
    ).rejects.toThrow('Only the organization owner');
    expect(prisma.membership.upsert).not.toHaveBeenCalled();
  });

  it('prevents modifying or removing the organization owner', async () => {
    access.requireMembership.mockResolvedValue({ role: 'OWNER', userId: 'owner-1' });

    await expect(
      service.updateRole('org_1', 'owner-1', 'owner-1', 'MEMBER'),
    ).rejects.toThrow('assign this role');
    await expect(
      service.removeMembership('org_1', 'owner-1', 'owner-1'),
    ).rejects.toThrow('remove this member');
  });
});
