import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';
import {
  CreateIntegrationDto,
  UpdateIntegrationDto,
  IntegrationQueryDto,
} from './enterprise-integration.dto.js';

@Injectable()
export class EnterpriseIntegrationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async createIntegration(
    organizationId: string,
    userId: string,
    dto: CreateIntegrationDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.integration.findFirst({
      where: {
        organizationId,
        type: dto.type,
        provider: dto.provider,
      },
    });
    if (existing) {
      throw new ConflictException(
        `Integration with type ${dto.type} and provider ${dto.provider} already exists.`,
      );
    }

    const integration = await this.prisma.integration.create({
      data: {
        organizationId,
        type: dto.type as any,
        provider: dto.provider,
        config: dto.config ?? {},
        credentials: dto.credentials ?? {},
        status: 'DISCONNECTED',
      },
    });

    await this.audit.log(
      userId,
      'ENTERPRISE_INTEGRATION_CREATED',
      'Integration' as any,
      integration.id,
      undefined,
      { type: dto.type, provider: dto.provider },
    );

    return integration;
  }

  async listIntegrations(
    organizationId: string,
    userId: string,
    dto: IntegrationQueryDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const take = dto.take ?? 20;
    const skip = dto.skip ?? 0;

    const where: Record<string, any> = { organizationId };
    if (dto.type) {
      where.type = dto.type;
    }
    if (dto.status) {
      where.status = dto.status;
    }
    if (dto.provider) {
      where.provider = dto.provider;
    }

    const [integrations, total] = await Promise.all([
      this.prisma.integration.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.integration.count({ where }),
    ]);

    return {
      items: integrations.map((i: (typeof integrations)[number]) => ({
        id: i.id,
        organizationId: i.organizationId,
        type: i.type,
        provider: i.provider,
        status: i.status,
        config: i.config as Record<string, unknown>,
        credentials: i.credentials as Record<string, unknown>,
        lastSyncedAt: i.lastSyncedAt?.toISOString() ?? null,
        createdAt: i.createdAt.toISOString(),
        updatedAt: i.updatedAt.toISOString(),
      })),
      total,
      take,
      skip,
    };
  }

  async getIntegration(
    id: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const integration = await this.prisma.integration.findUnique({
      where: { id },
    });
    if (!integration) {
      throw new NotFoundException('Integration not found.');
    }
    if (integration.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    return {
      id: integration.id,
      organizationId: integration.organizationId,
      type: integration.type,
      provider: integration.provider,
      status: integration.status,
      config: integration.config as Record<string, unknown>,
      credentials: integration.credentials as Record<string, unknown>,
      lastSyncedAt: integration.lastSyncedAt?.toISOString() ?? null,
      createdAt: integration.createdAt.toISOString(),
      updatedAt: integration.updatedAt.toISOString(),
    };
  }

  async updateIntegration(
    id: string,
    organizationId: string,
    userId: string,
    dto: UpdateIntegrationDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.integration.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Integration not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const data: Record<string, any> = {};
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.config !== undefined) data.config = dto.config;
    if (dto.credentials !== undefined) data.credentials = dto.credentials;

    const integration = await this.prisma.integration.update({
      where: { id },
      data,
    });

    await this.audit.log(
      userId,
      'ENTERPRISE_INTEGRATION_UPDATED',
      'Integration' as any,
      id,
      { status: existing.status },
      { status: dto.status },
    );

    return integration;
  }

  async deleteIntegration(
    id: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.integration.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Integration not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    await this.prisma.integration.delete({ where: { id } });

    await this.audit.log(
      userId,
      'ENTERPRISE_INTEGRATION_DELETED',
      'Integration' as any,
      id,
      { type: existing.type, provider: existing.provider },
      undefined,
    );

    return { id };
  }

  async syncIntegration(
    id: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const integration = await this.prisma.integration.findUnique({
      where: { id },
    });
    if (!integration) {
      throw new NotFoundException('Integration not found.');
    }
    if (integration.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const updated = await this.prisma.integration.update({
      where: { id },
      data: {
        status: 'CONNECTED',
        lastSyncedAt: new Date(),
      },
    });

    await this.audit.log(
      userId,
      'ENTERPRISE_INTEGRATION_SYNCED',
      'Integration' as any,
      id,
      { status: integration.status },
      { status: 'CONNECTED', lastSyncedAt: updated.lastSyncedAt },
    );

    return updated;
  }
}


