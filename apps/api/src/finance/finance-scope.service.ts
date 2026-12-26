import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type { UserRole } from '../prisma/prisma.types.js';

/**
 * Minimal shape of a FinanceEntity row used across the finance modules.
 * PrismaService exposes models as `any`, so this keeps call sites readable.
 */
export interface FinanceEntityLike {
  id: string;
  key: string;
  name: string;
  scope: string;
  functionalCurrency: string;
  reportingCurrency: string;
  accountingPeriod: string | null;
  timezone: string;
  country: string;
  taxConfig: unknown;
  organizationId: string | null;
}

/**
 * FinanceScopeService is the single authority for dual-scope finance isolation.
 *
 * Rules (Phase 1 — Strict Data Isolation):
 * - PLATFORM finance entities are only accessible to platform ADMIN users.
 * - ORGANIZATION finance entities are only accessible to members of the
 *   owning organization. Platform admins do NOT automatically gain access to
 *   customer finance; explicit membership is always required.
 */
@Injectable()
export class FinanceScopeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  /**
   * Loads a finance entity by id and verifies the caller is allowed to access
   * it according to its scope. Returns the entity when access is granted.
   */
  async assertCanAccess(
    userId: string,
    userRole: UserRole,
    financeEntityId: string,
  ): Promise<FinanceEntityLike> {
    const entity = (await this.prisma.financeEntity.findUnique({
      where: { id: financeEntityId },
    })) as FinanceEntityLike | null;

    if (!entity) {
      throw new NotFoundException('Finance entity not found.');
    }

    if (entity.scope === 'PLATFORM') {
      if (userRole !== 'ADMIN') {
        throw new ForbiddenException(
          'Platform finance access requires a platform administrator role.',
        );
      }
      return entity;
    }

    // ORGANIZATION scope: explicit membership is required even for admins.
    if (!entity.organizationId) {
      throw new ForbiddenException(
        'Organization finance entity is not linked to an organization.',
      );
    }

    await this.organizationAccess.requireMembership(entity.organizationId, userId);
    return entity;
  }

  /**
   * Verifies the caller is a platform admin and returns the single platform
   * finance entity. Used by the Platform Finance API.
   */
  async assertPlatformAccess(
    userId: string,
    userRole: UserRole,
  ): Promise<FinanceEntityLike> {
    if (userRole !== 'ADMIN') {
      throw new ForbiddenException(
        'Platform finance access requires a platform administrator role.',
      );
    }
    return this.getPlatformFinanceEntity();
  }

  async getPlatformFinanceEntity(): Promise<FinanceEntityLike> {
    const entity = (await this.prisma.financeEntity.findFirst({
      where: { scope: 'PLATFORM' },
    })) as FinanceEntityLike | null;

    if (!entity) {
      throw new NotFoundException(
        'Platform finance entity is not configured.',
      );
    }
    return entity;
  }

  async getOrganizationFinanceEntity(
    organizationId: string,
  ): Promise<FinanceEntityLike> {
    const entity = (await this.prisma.financeEntity.findFirst({
      where: { scope: 'ORGANIZATION', organizationId },
    })) as FinanceEntityLike | null;

    if (!entity) {
      throw new NotFoundException(
        'Organization finance entity is not configured.',
      );
    }
    return entity;
  }

  /**
   * Append-only audit trail entry for finance actions. Every privileged
   * mutation should record one so platform/customer isolation is auditable.
   */
  async recordAudit(params: {
    financeEntityId: string;
    actorId: string;
    action: string;
    entityType: string;
    entityId: string;
    oldValues?: unknown;
    newValues?: unknown;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return this.prisma.financeAuditEvent.create({
      data: {
        financeEntityId: params.financeEntityId,
        actorId: params.actorId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        oldValues: (params.oldValues ?? {}) as any,
        newValues: (params.newValues ?? {}) as any,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
    });
  }
}