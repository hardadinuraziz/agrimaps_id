import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IntegrationService } from './integration.service.js';

describe('IntegrationService', () => {
  let service: IntegrationService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      integration: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };
    access = {
      requireMembership: vi
        .fn()
        .mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new IntegrationService(prisma, access as never);
  });

  describe('create', () => {
    it('creates a disconnected integration', async () => {
      prisma.integration.findUnique.mockResolvedValue(null);
      prisma.integration.create.mockResolvedValue({ id: 'int_1' });

      const result = await service.create(
        { organizationId: 'org_1', type: 'WEATHER', provider: 'openweather' },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      expect(prisma.integration.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            type: 'WEATHER',
            provider: 'openweather',
            status: 'DISCONNECTED',
          }),
        }),
      );
      expect(result).toEqual({ id: 'int_1' });
    });

    it('rejects an invalid integration type', async () => {
      await expect(
        service.create(
          { organizationId: 'org_1', type: 'INVALID', provider: 'x' },
          'user_1',
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a duplicate organization/type/provider combination', async () => {
      prisma.integration.findUnique.mockResolvedValue({ id: 'existing' });

      await expect(
        service.create(
          {
            organizationId: 'org_1',
            type: 'WEATHER',
            provider: 'openweather',
          },
          'user_1',
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('connect / disconnect', () => {
    it('connects a disconnected integration', async () => {
      prisma.integration.findUnique.mockResolvedValue({
        id: 'int_1',
        organizationId: 'org_1',
        status: 'DISCONNECTED',
      });
      prisma.integration.update.mockResolvedValue({ id: 'int_1', status: 'CONNECTED' });

      const result = await service.connect('int_1', 'user_1');

      expect(prisma.integration.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { status: 'CONNECTED' },
        }),
      );
      expect(result.status).toBe('CONNECTED');
    });

    it('rejects connecting an already-connected integration', async () => {
      prisma.integration.findUnique.mockResolvedValue({
        id: 'int_1',
        organizationId: 'org_1',
        status: 'CONNECTED',
      });

      await expect(service.connect('int_1', 'user_1')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('disconnects a connected integration', async () => {
      prisma.integration.findUnique.mockResolvedValue({
        id: 'int_1',
        organizationId: 'org_1',
        status: 'CONNECTED',
      });
      prisma.integration.update.mockResolvedValue({
        id: 'int_1',
        status: 'DISCONNECTED',
      });

      const result = await service.disconnect('int_1', 'user_1');

      expect(prisma.integration.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: 'DISCONNECTED' } }),
      );
      expect(result.status).toBe('DISCONNECTED');
    });
  });

  describe('sync', () => {
    it('returns a stub sync result for a connected integration', async () => {
      prisma.integration.findUnique.mockResolvedValue({
        id: 'int_1',
        organizationId: 'org_1',
        type: 'WEATHER',
        provider: 'openweather',
        status: 'CONNECTED',
      });

      const result = await service.sync('int_1', 'user_1');

      expect(result.integrationId).toBe('int_1');
      expect(result.recordsSynced).toBe(0);
      expect(result.message).toContain('stub');
    });

    it('rejects syncing a disconnected integration', async () => {
      prisma.integration.findUnique.mockResolvedValue({
        id: 'int_1',
        organizationId: 'org_1',
        type: 'WEATHER',
        provider: 'openweather',
        status: 'DISCONNECTED',
      });

      await expect(service.sync('int_1', 'user_1')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('getOne', () => {
    it('throws NotFoundException for a missing integration', async () => {
      prisma.integration.findUnique.mockResolvedValue(null);

      await expect(service.getOne('missing', 'user_1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('getProviderCatalog', () => {
    it('returns the provider catalog keyed by type', () => {
      const catalog = service.getProviderCatalog();
      expect(catalog.WEATHER).toContain('openweather');
      expect(catalog.PAYMENT).toContain('stripe');
      expect(catalog.SATELLITE).toContain('sentinel');
    });
  });
});