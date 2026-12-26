import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface CreateIntegrationDto {
  organizationId: string;
  type: string;
  provider: string;
  config?: any;
  credentials?: any;
}

export interface UpdateIntegrationDto {
  config?: any;
  credentials?: any;
  status?: string;
}

const VALID_TYPES = [
  'WEATHER',
  'SATELLITE',
  'PAYMENT',
  'LOGISTICS',
  'ACCOUNTING',
  'OTHER',
];

const VALID_STATUSES = ['CONNECTED', 'DISCONNECTED', 'ERROR'];

// Known provider catalog for each integration type.
const PROVIDER_CATALOG: Record<string, string[]> = {
  WEATHER: ['openweather', 'weatherapi', 'accuweather'],
  SATELLITE: ['sentinel', 'planetscope', 'esri'],
  PAYMENT: ['stripe', 'midtrans', 'xendit'],
  LOGISTICS: ['jne', 'posindonesia', 'siCepat'],
  ACCOUNTING: ['quickbooks', 'xero', 'accurate'],
  OTHER: [],
};

@Injectable()
export class IntegrationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async create(dto: CreateIntegrationDto, userId: string) {
    await this.organizationAccess.requireMembership(
      dto.organizationId,
      userId,
    );

    if (!VALID_TYPES.includes(dto.type)) {
      throw new BadRequestException(
        `Invalid integration type. Valid types: ${VALID_TYPES.join(', ')}`,
      );
    }

    const existing = await this.prisma.integration.findUnique({
      where: {
        organizationId_type_provider: {
          organizationId: dto.organizationId,
          type: dto.type,
          provider: dto.provider,
        },
      },
    });

    if (existing) {
      throw new BadRequestException(
        `An integration of type ${dto.type} with provider ${dto.provider} already exists for this organization.`,
      );
    }

    return this.prisma.integration.create({
      data: {
        organizationId: dto.organizationId,
        type: dto.type,
        provider: dto.provider,
        status: 'DISCONNECTED',
        config: dto.config ?? {},
        credentials: dto.credentials ?? {},
      },
    });
  }

  async list(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);

    return this.prisma.integration.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getOne(integrationId: string, userId: string) {
    const integration = await this.prisma.integration.findUnique({
      where: { id: integrationId },
    });

    if (!integration) {
      throw new NotFoundException('Integration not found.');
    }

    await this.organizationAccess.requireMembership(
      integration.organizationId,
      userId,
    );

    return integration;
  }

  async update(
    integrationId: string,
    dto: UpdateIntegrationDto,
    userId: string,
  ) {
    const integration = await this.getOne(integrationId, userId);

    if (dto.status && !VALID_STATUSES.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid status. Valid statuses: ${VALID_STATUSES.join(', ')}`,
      );
    }

    return this.prisma.integration.update({
      where: { id: integrationId },
      data: {
        config: dto.config,
        credentials: dto.credentials,
        status: dto.status,
      },
    });
  }

  async connect(integrationId: string, userId: string) {
    const integration = await this.getOne(integrationId, userId);

    if (integration.status === 'CONNECTED') {
      throw new BadRequestException('Integration is already connected.');
    }

    return this.prisma.integration.update({
      where: { id: integrationId },
      data: { status: 'CONNECTED' },
    });
  }

  async disconnect(integrationId: string, userId: string) {
    const integration = await this.getOne(integrationId, userId);

    if (integration.status === 'DISCONNECTED') {
      throw new BadRequestException('Integration is already disconnected.');
    }

    return this.prisma.integration.update({
      where: { id: integrationId },
      data: { status: 'DISCONNECTED' },
    });
  }

  async sync(integrationId: string, userId: string) {
    const integration = await this.getOne(integrationId, userId);

    if (integration.status !== 'CONNECTED') {
      throw new BadRequestException(
        'Cannot sync a disconnected integration. Connect it first.',
      );
    }

    // Stub sync: record the sync timestamp. A real implementation would call
    // the provider API and persist the fetched data.
    return {
      integrationId,
      type: integration.type,
      provider: integration.provider,
      syncedAt: new Date().toISOString(),
      recordsSynced: 0,
      message: 'Integration sync completed (stub - no provider call made).',
    };
  }

  async delete(integrationId: string, userId: string) {
    const integration = await this.getOne(integrationId, userId);

    return this.prisma.integration.delete({
      where: { id: integrationId },
    });
  }

  getProviderCatalog() {
    return PROVIDER_CATALOG;
  }
}