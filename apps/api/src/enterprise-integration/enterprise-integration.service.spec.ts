import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EnterpriseIntegrationService } from './enterprise-integration.service.js';

describe('EnterpriseIntegrationService', () => {
  let service: EnterpriseIntegrationService;
  let prisma: any;
  let access: any;
  let audit: any;

  beforeEach(() => {
    prisma = {
      integration: {
        findFirst: vi.fn(),
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        count: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };
    access = {
      requireMembership: vi.fn().mockResolvedValue({ role: 'ADMIN', userId: 'user_1' }),
    };
    audit = {
      log: vi.fn(),
    };
    service = new EnterpriseIntegrationService(prisma as never, access as never, audit as never);
  });

  it('creates an integration', async () => {
    prisma.integration.findFirst.mockResolvedValue(null);
    prisma.integration.create.mockResolvedValue({
      id: 'int1',
      organizationId: 'org_1',
      type: 'WEATHER',
      provider: 'acme',
      status: 'DISCONNECTED',
    });

    const result = await service.createIntegration(
      'org_1',
      'user_1',
      { type: 'WEATHER', provider: 'acme', config: {}, credentials: {} },
    );

    expect(result.id).toBe('int1');
    expect(audit.log).toHaveBeenCalled();
  });

  it('throws on duplicate integration', async () => {
    prisma.integration.findFirst.mockResolvedValue({
      id: 'int1',
      organizationId: 'org_1',
      type: 'WEATHER',
      provider: 'acme',
    });

    await expect(
      service.createIntegration(
        'org_1',
        'user_1',
        { type: 'WEATHER', provider: 'acme' },
      ),
    ).rejects.toThrow('already exists.');
  });

  it('lists integrations with filters', async () => {
    prisma.integration.findMany.mockResolvedValue([]);
    prisma.integration.count.mockResolvedValue(0);

    const result = await service.listIntegrations(
      'org_1',
      'user_1',
      { type: 'WEATHER', status: 'CONNECTED', take: 10, skip: 0 },
    );

    expect(result.items).toHaveLength(0);
    expect(result.total).toBe(0);
  });

  it('syncs an integration', async () => {
    const now = new Date();
    prisma.integration.findUnique.mockResolvedValue({
      id: 'int1',
      organizationId: 'org_1',
      status: 'DISCONNECTED',
    });
    prisma.integration.update.mockResolvedValue({
      id: 'int1',
      organizationId: 'org_1',
      status: 'CONNECTED',
      lastSyncedAt: now,
    });

    const result = await service.syncIntegration('int1', 'org_1', 'user_1');

    expect(result.status).toBe('CONNECTED');
    expect(audit.log).toHaveBeenCalled();
  });

  it('throws when integration not found', async () => {
    prisma.integration.findUnique.mockResolvedValue(null);

    await expect(
      service.getIntegration('missing', 'org_1', 'user_1'),
    ).rejects.toThrow('not found.');
  });

  it('throws on tenant isolation violation', async () => {
    prisma.integration.findUnique.mockResolvedValue({
      id: 'int1',
      organizationId: 'org_2',
    });

    await expect(
      service.getIntegration('int1', 'org_1', 'user_1'),
    ).rejects.toThrow('Tenant isolation violation.');
  });

  it('deletes an integration', async () => {
    prisma.integration.findUnique.mockResolvedValue({
      id: 'int1',
      organizationId: 'org_1',
      type: 'WEATHER',
      provider: 'acme',
    });
    prisma.integration.delete.mockResolvedValue({});

    const result = await service.deleteIntegration('int1', 'org_1', 'user_1');

    expect(result).toEqual({ id: 'int1' });
    expect(audit.log).toHaveBeenCalled();
  });
});
