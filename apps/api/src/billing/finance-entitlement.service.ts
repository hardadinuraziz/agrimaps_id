import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EntitlementService } from './entitlement.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';

export interface CheckFinanceEntitlementDto {
  key: string;
  organizationId?: string;
}

export interface ReserveAICreditsDto {
  estimatedCredits: number;
  organizationId?: string;
  ttlSeconds?: number;
}

export interface AICreditReservation {
  reservedId: string;
  subscriptionId: string;
  metric: string;
  quantity: number;
  reservedAt: Date;
  expiresAt: Date;
}

export interface FinanceEntitlementResolution {
  plan: string;
  status: string;
  allAllowed: boolean;
  entitlements: Array<{
    key: string;
    allowed: boolean;
    currentUsage?: number;
    limit?: number | null;
    reason?: string;
  }>;
}

@Injectable()
export class FinanceEntitlementService {
  constructor(
    private readonly entitlementService: EntitlementService,
    private readonly organizationAccess: OrganizationAccessService,
    private readonly prisma: PrismaService,
  ) {}

  async checkFinanceEntitlement(
    userId: string,
    dto: CheckFinanceEntitlementDto,
  ) {
    const { key, organizationId } = dto;

    if (organizationId) {
      await this.organizationAccess.requireMembership(organizationId, userId);
    }

    const check = await this.entitlementService.checkEntitlement(
      userId,
      key as any,
      organizationId,
    );

    return {
      key,
      allowed: check.allowed,
      limit: check.limit,
      currentUsage: check.currentUsage,
      reason: check.reason,
    };
  }

  async getFinanceEntitlements(
    userId: string,
    organizationId?: string,
  ): Promise<FinanceEntitlementResolution> {
    if (organizationId) {
      await this.organizationAccess.requireMembership(organizationId, userId);
    }

    const resolution = await this.entitlementService.checkEntitlements(
      userId,
      organizationId,
    );

    const financeEntitlements = resolution.entitlements.filter((e) =>
      e.key.startsWith('finance.') || e.key === 'ai.credits',
    );

    return {
      plan: resolution.plan,
      status: resolution.status,
      allAllowed: resolution.allAllowed,
      entitlements: financeEntitlements.map((e) => ({
        key: e.key,
        allowed: e.allowed,
        currentUsage: e.currentUsage,
        limit: e.limit,
        reason: e.reason,
      })),
    };
  }

  async checkFinanceAccountLimit(
    userId: string,
    organizationId?: string,
  ) {
    const check = await this.entitlementService.checkEntitlement(
      userId,
      'finance.accounts.max_count' as any,
      organizationId,
    );

    return {
      allowed: check.allowed,
      currentUsage: check.currentUsage ?? 0,
      limit: check.limit,
      reason: check.reason,
    };
  }

  async reserveAICredits(
    userId: string,
    dto: ReserveAICreditsDto,
  ): Promise<AICreditReservation> {
    const { estimatedCredits, organizationId, ttlSeconds = 300 } = dto;

    if (estimatedCredits <= 0) {
      throw new BadRequestException('Estimated credits must be greater than 0.');
    }

    const reservation = await this.entitlementService.reserveUsage(
      userId,
      'ai.credits',
      estimatedCredits,
      ttlSeconds,
      organizationId,
    );

    return {
      reservedId: reservation.reservedId,
      subscriptionId: reservation.subscriptionId,
      metric: reservation.metric,
      quantity: reservation.quantity,
      reservedAt: reservation.reservedAt,
      expiresAt: reservation.expiresAt,
    };
  }

  async commitAICredits(
    userId: string,
    reservedId: string,
    organizationId?: string,
  ): Promise<void> {
    // Parse reservedId to extract subscriptionId and metric
    const parts = reservedId.split(':');
    if (parts.length < 2) {
      throw new BadRequestException('Invalid reserved ID format.');
    }

    const subscriptionId = parts[0];
    const metric = parts[1];

    // Verify the reservation belongs to the user's subscription
    const subscription = await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found.');
    }

    if (
      organizationId &&
      subscription.organizationId !== organizationId
    ) {
      throw new ForbiddenException('Subscription does not belong to this organization.');
    }

    if (
      !organizationId &&
      subscription.userId !== userId
    ) {
      throw new ForbiddenException('Subscription does not belong to this user.');
    }

    await this.entitlementService.commitReservation(
      userId,
      metric,
      1, // quantity is already tracked by the counter value
      organizationId,
    );
  }

  async releaseAICredits(
    userId: string,
    reservedId: string,
    quantity: number,
    organizationId?: string,
  ): Promise<void> {
    const parts = reservedId.split(':');
    if (parts.length < 2) {
      throw new BadRequestException('Invalid reserved ID format.');
    }

    const metric = parts[1];

    await this.entitlementService.releaseReservation(
      userId,
      metric,
      quantity,
      organizationId,
    );
  }

  async incrementFinanceAccountCount(
    userId: string,
    organizationId?: string,
    quantity: number = 1,
  ) {
    // Check current entitlement first for a clear error message
    const check = await this.entitlementService.checkEntitlement(
      userId,
      'finance.accounts.max_count' as any,
      organizationId,
    );

    if (!check.allowed && check.reason === 'Quota exceeded') {
      throw new BadRequestException(
        `Finance account limit would be exceeded (limit: ${check.limit}).`,
      );
    }

    // Reserve the quota atomically via the existing entitlement service
    await this.entitlementService.reserveUsage(
      userId,
      'finance.accounts.count',
      quantity,
      3600 * 24 * 365, // 1 year TTL for permanent account count
      organizationId,
    );
  }

  async decrementFinanceAccountCount(
    userId: string,
    organizationId?: string,
    quantity: number = 1,
  ) {
    await this.entitlementService.releaseReservation(
      userId,
      'finance.accounts.count',
      quantity,
      organizationId,
    );
  }

  async getAICreditBalance(
    userId: string,
    organizationId?: string,
  ) {
    const check = await this.entitlementService.checkEntitlement(
      userId,
      'ai.credits' as any,
      organizationId,
    );

    return {
      limit: check.limit,
      currentUsage: check.currentUsage ?? 0,
      remaining:
        check.limit !== null
          ? Math.max(0, (check.limit ?? 0) - (check.currentUsage ?? 0))
          : null,
      allowed: check.allowed,
    };
  }
}
