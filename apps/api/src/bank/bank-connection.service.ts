import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { BankProviderRegistry } from './bank-provider-registry.service.js';

type FinanceScope = 'PLATFORM' | 'ORGANIZATION';

@Injectable()
export class BankConnectionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
    private readonly bankProviderRegistry: BankProviderRegistry,
  ) {}

  async getOrCreateFinanceEntity(
    userId: string,
    scope: FinanceScope,
    organizationId?: string,
  ) {
    if (scope === 'PLATFORM') {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.role !== 'ADMIN') {
        throw new ForbiddenException('Platform finance entity requires ADMIN role.');
      }

      let entity = await this.prisma.financeEntity.findFirst({
        where: { scope: 'PLATFORM', key: 'platform_main' },
      });

      if (!entity) {
        entity = await this.prisma.financeEntity.create({
          data: {
            key: 'platform_main',
            name: 'AgriMap AI Platform',
            scope: 'PLATFORM',
            functionalCurrency: 'IDR',
            reportingCurrency: 'IDR',
            accountingPeriod: 'monthly',
            timezone: 'Asia/Jakarta',
            country: 'ID',
            taxConfig: {},
            createdBy: userId,
          },
        });
      }

      return entity;
    }

    if (scope === 'ORGANIZATION') {
      if (!organizationId) {
        throw new BadRequestException('organizationId is required for ORGANIZATION scope.');
      }

      await this.organizationAccess.requireMembership(organizationId, userId);

      let entity = await this.prisma.financeEntity.findFirst({
        where: {
          scope: 'ORGANIZATION',
          organizationId,
        },
      });

      if (!entity) {
        const org = await this.prisma.organization.findUnique({
          where: { id: organizationId },
        });
        if (!org) {
          throw new NotFoundException('Organization not found.');
        }

        entity = await this.prisma.financeEntity.create({
          data: {
            key: `org_${organizationId}`,
            name: org.name,
            scope: 'ORGANIZATION',
            functionalCurrency: 'IDR',
            reportingCurrency: 'IDR',
            accountingPeriod: 'monthly',
            timezone: 'Asia/Jakarta',
            country: 'ID',
            taxConfig: {},
            organizationId,
            createdBy: userId,
          },
        });
      }

      return entity;
    }

    throw new BadRequestException(`Invalid scope: ${scope}`);
  }

  async connectBank(
    userId: string,
    financeEntityId: string,
    provider: string,
    redirectUrl: string,
  ) {
    const entity = await this.prisma.financeEntity.findUnique({
      where: { id: financeEntityId },
    });

    if (!entity) {
      throw new NotFoundException('Finance entity not found.');
    }

    if (entity.scope === 'ORGANIZATION' && entity.organizationId) {
      await this.organizationAccess.requireMembership(
        entity.organizationId,
        userId,
      );
    } else if (entity.scope === 'PLATFORM') {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.role !== 'ADMIN') {
        throw new ForbiddenException('Platform bank connections require ADMIN role.');
      }
    }

    const bankProvider = this.bankProviderRegistry.getProvider(provider);

    const consent = await bankProvider.initiateConsent(financeEntityId, redirectUrl);

    const connection = await this.prisma.bankConnection.create({
      data: {
        financeEntityId,
        provider,
        connectionStatus: 'PENDING',
        externalConnectionId: consent.externalConsentId,
        consentExpiresAt: consent.expiresAt,
        scope: consent.scope.join(','),
        isReadOnly: true,
        createdBy: userId,
      },
    });

    return {
      connectionId: connection.id,
      consentUrl: consent.consentUrl,
      externalConsentId: consent.externalConsentId,
      expiresAt: consent.expiresAt,
    };
  }

  async completeConnection(
    userId: string,
    connectionId: string,
    callbackParams: Record<string, string>,
  ) {
    const connection = await this.prisma.bankConnection.findUnique({
      where: { id: connectionId },
      include: { financeEntity: true },
    });

    if (!connection) {
      throw new NotFoundException('Bank connection not found.');
    }

    if (connection.financeEntity.scope === 'ORGANIZATION' && connection.financeEntity.organizationId) {
      await this.organizationAccess.requireMembership(
        connection.financeEntity.organizationId,
        userId,
      );
    } else if (connection.financeEntity.scope === 'PLATFORM') {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.role !== 'ADMIN') {
        throw new ForbiddenException('Platform bank connections require ADMIN role.');
      }
    }

    const bankProvider = this.bankProviderRegistry.getProvider(connection.provider);

    const result = await bankProvider.completeConsent(
      connection.financeEntityId,
      connection.externalConnectionId ?? '',
      callbackParams,
    );

    const encryptedToken = bankProvider.encryptCredential(result.accessToken);
    let encryptedRefreshToken: string | null = null;
    if (result.refreshToken) {
      encryptedRefreshToken = bankProvider.encryptCredential(result.refreshToken);
    }

    const updated = await this.prisma.bankConnection.update({
      where: { id: connectionId },
      data: {
        connectionStatus: 'ACTIVE',
        encryptedToken,
        encryptedRefreshToken,
        tokenExpiresAt: result.expiresAt,
        updatedBy: userId,
      },
    });

    return {
      connectionId: updated.id,
      status: updated.connectionStatus,
      tokenExpiresAt: updated.tokenExpiresAt,
    };
  }

  async listConnections(userId: string, financeEntityId?: string) {
    const where: Record<string, unknown> = {};
    if (financeEntityId) {
      where.financeEntityId = financeEntityId;
    }

    const connections = await this.prisma.bankConnection.findMany({
      where,
      include: {
        financeEntity: true,
        bankAccounts: true,
        syncJobs: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return connections.map((conn: typeof connections[number]) => ({
      id: conn.id,
      provider: conn.provider,
      connectionStatus: conn.connectionStatus,
      lastSyncAt: conn.lastSyncAt,
      lastSyncStatus: conn.lastSyncStatus,
      lastSyncError: conn.lastSyncError,
      isReadOnly: conn.isReadOnly,
      createdAt: conn.createdAt,
      bankAccounts: conn.bankAccounts.map((acc: typeof conn.bankAccounts[number]) => ({
        id: acc.id,
        externalAccountId: acc.externalAccountId,
        accountNumber: acc.accountNumber,
        accountName: acc.accountName,
        currency: acc.currency,
        balance: acc.balance,
        isActive: acc.isActive,
      })),
      recentSyncs: conn.syncJobs.map((job: typeof conn.syncJobs[number]) => ({
        id: job.id,
        status: job.status,
        transactionsSynced: job.transactionsSynced,
        errorMessage: job.errorMessage,
        createdAt: job.createdAt,
      })),
    }));
  }

  async revokeConnection(userId: string, connectionId: string) {
    const connection = await this.prisma.bankConnection.findUnique({
      where: { id: connectionId },
      include: { financeEntity: true },
    });

    if (!connection) {
      throw new NotFoundException('Bank connection not found.');
    }

    if (connection.financeEntity.scope === 'ORGANIZATION' && connection.financeEntity.organizationId) {
      await this.organizationAccess.requireMembership(
        connection.financeEntity.organizationId,
        userId,
      );
    } else if (connection.financeEntity.scope === 'PLATFORM') {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.role !== 'ADMIN') {
        throw new ForbiddenException('Platform bank connections require ADMIN role.');
      }
    }

    const bankProvider = this.bankProviderRegistry.getProvider(connection.provider);

    await bankProvider.revokeConsent(connectionId).catch(() => {
      // Revocation failure should not block local revocation
    });

    const updated = await this.prisma.bankConnection.update({
      where: { id: connectionId },
      data: {
        connectionStatus: 'REVOKED',
        encryptedToken: null,
        encryptedRefreshToken: null,
        tokenExpiresAt: null,
        updatedBy: userId,
      },
    });

    return {
      connectionId: updated.id,
      status: updated.connectionStatus,
    };
  }

  async getConnectionStatus(userId: string, connectionId: string) {
    const connection = await this.prisma.bankConnection.findUnique({
      where: { id: connectionId },
      include: { financeEntity: true },
    });

    if (!connection) {
      throw new NotFoundException('Bank connection not found.');
    }

    if (connection.financeEntity.scope === 'ORGANIZATION' && connection.financeEntity.organizationId) {
      await this.organizationAccess.requireMembership(
        connection.financeEntity.organizationId,
        userId,
      );
    } else if (connection.financeEntity.scope === 'PLATFORM') {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.role !== 'ADMIN') {
        throw new ForbiddenException('Platform bank connections require ADMIN role.');
      }
    }

    return {
      connectionId: connection.id,
      provider: connection.provider,
      connectionStatus: connection.connectionStatus,
      lastSyncAt: connection.lastSyncAt,
      lastSyncStatus: connection.lastSyncStatus,
      lastSyncError: connection.lastSyncError,
      isReadOnly: connection.isReadOnly,
      consentExpiresAt: connection.consentExpiresAt,
      tokenExpiresAt: connection.tokenExpiresAt,
    };
  }
}
