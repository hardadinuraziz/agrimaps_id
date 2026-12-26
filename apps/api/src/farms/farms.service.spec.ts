import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FarmsService } from './farms.service.js';

describe('FarmsService tenant access', () => {
  let service: FarmsService;
  let prisma: {
    farm: {
      findMany: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
    membership: {
      findMany: ReturnType<typeof vi.fn>;
    };
  };
  let access: {
    requireMembership: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      farm: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      membership: {
        findMany: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new FarmsService(prisma as never, access as never);
  });

  it('lists only farms for organizations the user is a member of', async () => {
    prisma.membership.findMany.mockResolvedValue([
      { organizationId: 'org_1' },
      { organizationId: 'org_2' },
    ]);
    prisma.farm.findMany.mockResolvedValue([]);

    await service.findAll('user_1');

    expect(prisma.farm.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId: { in: ['org_1', 'org_2'] } },
      }),
    );
  });

  it('returns empty array when user has no memberships', async () => {
    prisma.membership.findMany.mockResolvedValue([]);

    const result = await service.findAll('user_1');

    expect(result).toEqual([]);
    expect(prisma.farm.findMany).not.toHaveBeenCalled();
  });

  it('does not return a farm in an organization the user is not a member of', async () => {
    prisma.farm.findFirst.mockResolvedValue({
      id: 'farm_1',
      organizationId: 'org_999',
    });
    access.requireMembership.mockRejectedValue(new NotFoundException('Organization not found.'));

    await expect(service.findOne('farm_1', 'user_1')).rejects.toThrow(
      NotFoundException,
    );
    expect(access.requireMembership).toHaveBeenCalledWith('org_999', 'user_1');
  });

  it('checks membership before creating a farm', async () => {
    prisma.farm.create.mockResolvedValue({ id: 'farm_new' });

    await service.create(
      {
        name: 'New Farm',
        organizationId: 'org_1',
        user: { connect: { id: 'user_1' } },
      },
      'user_1',
    );

    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
    expect(prisma.farm.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'New Farm',
          organizationId: 'org_1',
        }),
      }),
    );
  });

  it('does not allow organizationId manipulation on update', async () => {
    prisma.farm.findFirst.mockResolvedValue({
      id: 'farm_1',
      organizationId: 'org_1',
    });
    prisma.farm.update.mockResolvedValue({ id: 'farm_1' });

    await service.update(
      'farm_1',
      { name: 'New Name', organizationId: 'org_hacked' },
      'user_1',
    );

    expect(prisma.farm.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.not.objectContaining({ organizationId: 'org_hacked' }),
      }),
    );
  });

  it('checks membership before deleting a farm', async () => {
    prisma.farm.findFirst.mockResolvedValue({
      id: 'farm_1',
      organizationId: 'org_1',
    });
    prisma.farm.delete.mockResolvedValue({ id: 'farm_1' });

    await service.remove('farm_1', 'user_1');

    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
    expect(prisma.farm.delete).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'farm_1' } }),
    );
  });
});
