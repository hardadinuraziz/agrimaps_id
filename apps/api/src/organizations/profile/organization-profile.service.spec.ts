import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrganizationProfileService } from './organization-profile.service.js';

describe('OrganizationProfileService', () => {
  let service: OrganizationProfileService;
  let prisma: {
    organizationProfile: {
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
    logOrganizationProfile: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      organizationProfile: {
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
      logOrganizationProfile: vi.fn(),
    };
    service = new OrganizationProfileService(prisma as never, access as never, audit as never);
  });

  it('gets existing profile', async () => {
    prisma.organizationProfile.findUnique.mockResolvedValue({
      organizationId: 'org_1',
      businessType: 'FARM',
    });
    const result = await service.getOrCreate('org_1', 'user_1');
    expect(result).toEqual({ organizationId: 'org_1', businessType: 'FARM' });
    expect(prisma.organizationProfile.create).not.toHaveBeenCalled();
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('creates profile when none exists', async () => {
    prisma.organizationProfile.findUnique.mockResolvedValue(null);
    prisma.organizationProfile.create.mockResolvedValue({
      organizationId: 'org_1',
    });
    const result = await service.getOrCreate('org_1', 'user_1');
    expect(result).toEqual({ organizationId: 'org_1' });
    expect(prisma.organizationProfile.create).toHaveBeenCalledWith({
      data: { organizationId: 'org_1' },
    });
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('updates profile', async () => {
    prisma.organizationProfile.findUnique.mockResolvedValue({
      organizationId: 'org_1',
    });
    prisma.organizationProfile.update.mockResolvedValue({
      organizationId: 'org_1',
      businessType: 'COOPERATIVE',
    });
    const result = await service.update('org_1', { businessType: 'COOPERATIVE' }, 'user_1');
    expect(result.businessType).toBe('COOPERATIVE');
    expect(prisma.organizationProfile.update).toHaveBeenCalledWith({
      where: { organizationId: 'org_1' },
      data: { businessType: 'COOPERATIVE', updatedBy: 'user_1' },
    });
    expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
  });

  it('throws when profile not found for update', async () => {
    prisma.organizationProfile.findUnique.mockResolvedValue(null);
    access.requireMembership.mockResolvedValue({ role: 'ADMIN', userId: 'user_1' });
    await expect(
      service.update('org_1', { businessType: 'COOPERATIVE' }, 'user_1'),
    ).rejects.toThrow('not found.');
  });
});
