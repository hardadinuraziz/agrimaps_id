import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrganizationsService } from './organizations.service.js';

describe('OrganizationsService', () => {
  let service: OrganizationsService;
  let prisma: {
    organization: {
      create: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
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
      organization: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'OWNER', userId: 'owner-1' }),
      requireRole: vi.fn().mockResolvedValue({ role: 'OWNER', userId: 'owner-1' }),
    };
    service = new OrganizationsService(prisma as never, access as never);
  });

  it('creates an organization and owner membership atomically', async () => {
    prisma.organization.create.mockResolvedValue({
      id: 'org_1',
      name: 'Green Valley Farms',
      slug: 'green-valley-farms',
      members: [{ userId: 'user_123', role: 'OWNER' }],
    });

    await expect(
      service.create({
        name: 'Green Valley Farms',
        ownerId: 'user_123',
      }),
    ).resolves.toMatchObject({
      name: 'Green Valley Farms',
      members: [{ userId: 'user_123', role: 'OWNER' }],
    });

    expect(prisma.organization.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          owner: { connect: { id: 'user_123' } },
          members: {
            create: {
              user: { connect: { id: 'user_123' } },
              role: 'OWNER',
            },
          },
        }),
      }),
    );
  });

  it('lists only organizations with a membership for the requester', async () => {
    prisma.organization.findMany.mockResolvedValue([]);

    await service.findAll('user_1');

    expect(prisma.organization.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { members: { some: { userId: 'user_1' } } },
      }),
    );
  });

  it('requires membership to read and manager role to update', async () => {
    prisma.organization.findUnique.mockResolvedValue({ id: 'org_1' });
    await service.findOne('org_1', 'user_1');
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');

    prisma.organization.update.mockResolvedValue({ id: 'org_1', name: 'Updated' });
    await service.update('org_1', 'user_1', { name: 'Updated' });
    expect(access.requireRole).toHaveBeenCalledWith('org_1', 'user_1', ['OWNER', 'ADMIN']);
  });

  it('permits organization deletion only for the owner', async () => {
    prisma.organization.delete.mockResolvedValue({ id: 'org_1' });

    await service.remove('org_1', 'owner-1');

    expect(access.requireRole).toHaveBeenCalledWith('org_1', 'owner-1', ['OWNER']);
  });
});
