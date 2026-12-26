import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FieldsService } from './fields.service.js';

describe('FieldsService tenant access', () => {
  let service: FieldsService;
  let prisma: {
    farm: {
      findFirst: ReturnType<typeof vi.fn>;
    };
    field: {
      findMany: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };
  let access: {
    requireMembership: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      farm: { findFirst: vi.fn() },
      field: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new FieldsService(prisma as never, access as never);
  });

  it('checks farm ownership before listing fields', async () => {
    prisma.farm.findFirst.mockResolvedValue({ id: 'farm_1', organizationId: 'org_1' });
    prisma.field.findMany.mockResolvedValue([]);

    await service.findByFarm('farm_1', 'user_1');

    expect(prisma.farm.findFirst).toHaveBeenCalledWith({
      where: { id: 'farm_1' },
      select: { id: true, organizationId: true },
    });
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
    expect(prisma.field.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { farmId: 'farm_1' } }),
    );
  });

  it("rejects listing fields through a farm outside the user's tenant", async () => {
    prisma.farm.findFirst.mockResolvedValue({ id: 'farm_2', organizationId: 'org_2' });
    access.requireMembership.mockRejectedValue(new NotFoundException('Organization not found.'));

    await expect(service.findByFarm('farm_2', 'user_1')).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.field.findMany).not.toHaveBeenCalled();
  });

  it('returns null farm as not found', async () => {
    prisma.farm.findFirst.mockResolvedValue(null);

    await expect(service.findByFarm('farm_999', 'user_1')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('checks membership before creating a field', async () => {
    prisma.farm.findFirst.mockResolvedValue({ id: 'farm_1', organizationId: 'org_1' });
    prisma.field.create.mockResolvedValue({ id: 'field_new' });

    await service.create('farm_1', 'user_1', {
      name: 'New Field',
      fieldCode: 'FLD-001',
      cropType: 'Padi',
      areaHectares: 12.5,
      perimeterMeters: 450,
      boundaryGeoJson: '{"type":"Polygon","coordinates":[]}',
    });

    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
    expect(prisma.field.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'New Field',
          fieldCode: 'FLD-001',
          farm: { connect: { id: 'farm_1' } },
        }),
      }),
    );
  });

  it('checks membership before updating a field', async () => {
    prisma.field.findFirst.mockResolvedValue({
      id: 'field_1',
      farmId: 'farm_1',
      farm: { organizationId: 'org_1' },
    });
    prisma.field.update.mockResolvedValue({ id: 'field_1' });

    await service.update('field_1', 'farm_1', 'user_1', { name: 'Updated' });

    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
    expect(prisma.field.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'field_1' },
        data: { name: 'Updated' },
      }),
    );
  });

  it('checks membership before deleting a field', async () => {
    prisma.field.findFirst.mockResolvedValue({
      id: 'field_1',
      farmId: 'farm_1',
      farm: { organizationId: 'org_1' },
    });
    prisma.field.delete.mockResolvedValue({ id: 'field_1' });

    await service.remove('field_1', 'farm_1', 'user_1');

    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
    expect(prisma.field.delete).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'field_1' } }),
    );
  });
});
