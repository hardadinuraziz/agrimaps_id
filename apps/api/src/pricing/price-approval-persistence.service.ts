import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PriceAuditLogPersistenceService } from './price-audit-log-persistence.service.js';

export type PriceApprovalStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'ARCHIVED';

export interface PriceApprovalState {
  planPriceId: string;
  status: PriceApprovalStatus;
  requestedBy: string | null;
  approvedBy: string | null;
  requestedAt: Date | null;
  approvedAt: Date | null;
  rejectionReason: string | null;
  effectiveDate: Date | null;
  scheduledPublishAt: Date | null;
  publishedAt: Date | null;
  version: number;
}

/**
 * PersistentPriceApprovalService persists the pricing approval lifecycle to the
 * database (PriceApprovalRequest and PriceAuditLogEntry models) instead of
 * an in-memory store.
 *
 * Rules enforced:
 * - Only DRAFT prices can be submitted for approval (→ PENDING_APPROVAL)
 * - Only PENDING_APPROVAL prices can be approved (→ APPROVED) or rejected (→ DRAFT)
 * - The creator of a pending price CANNOT approve their own price
 * - Only APPROVED prices can be published (→ PUBLISHED)
 * - PUBLISHED prices are immutable: any change creates a new DRAFT version
 * - Every state transition writes an audit log entry
 */
@Injectable()
export class PersistentPriceApprovalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: PriceAuditLogPersistenceService,
  ) {}

  private async getState(
    planPriceId: string,
  ): Promise<PriceApprovalState | null> {
    const row = await this.prisma.priceApprovalRequest.findUnique({
      where: { planPriceId },
      include: {
        requestedByUser: { select: { id: true, email: true } },
        approvedByUser: { select: { id: true, email: true } },
      },
    });
    if (!row) return null;

    return {
      planPriceId: row.planPriceId,
      status: row.status as PriceApprovalStatus,
      requestedBy: row.requestedBy ?? null,
      approvedBy: row.approvedBy ?? null,
      requestedAt: row.requestedAt ?? null,
      approvedAt: row.approvedAt ?? null,
      rejectionReason: row.rejectionReason ?? null,
      effectiveDate: row.effectiveDate ?? null,
      scheduledPublishAt: row.scheduledPublishAt ?? null,
      publishedAt: row.publishedAt ?? null,
      version: row.version,
    };
  }

  private async setState(
    planPriceId: string,
    data: Partial<PriceApprovalState>,
  ): Promise<PriceApprovalState> {
    const row = await this.prisma.priceApprovalRequest.update({
      where: { planPriceId },
      data: {
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.requestedBy !== undefined ? { requestedBy: data.requestedBy } : {}),
        ...(data.approvedBy !== undefined ? { approvedBy: data.approvedBy } : {}),
        ...(data.requestedAt !== undefined ? { requestedAt: data.requestedAt } : {}),
        ...(data.approvedAt !== undefined ? { approvedAt: data.approvedAt } : {}),
        ...(data.rejectionReason !== undefined ? { rejectionReason: data.rejectionReason } : {}),
        ...(data.effectiveDate !== undefined ? { effectiveDate: data.effectiveDate } : {}),
        ...(data.scheduledPublishAt !== undefined ? { scheduledPublishAt: data.scheduledPublishAt } : {}),
        ...(data.publishedAt !== undefined ? { publishedAt: data.publishedAt } : {}),
        ...(data.version !== undefined ? { version: data.version } : {}),
      },
      include: {
        requestedByUser: { select: { id: true, email: true } },
        approvedByUser: { select: { id: true, email: true } },
      },
    });

    return {
      planPriceId: row.planPriceId,
      status: row.status as PriceApprovalStatus,
      requestedBy: row.requestedBy ?? null,
      approvedBy: row.approvedBy ?? null,
      requestedAt: row.requestedAt ?? null,
      approvedAt: row.approvedAt ?? null,
      rejectionReason: row.rejectionReason ?? null,
      effectiveDate: row.effectiveDate ?? null,
      scheduledPublishAt: row.scheduledPublishAt ?? null,
      publishedAt: row.publishedAt ?? null,
      version: row.version,
    };
  }

  async initDraft(
    planPriceId: string,
    actorId: string,
    version: number,
    effectiveDate: Date | null = null,
    scheduledPublishAt: Date | null = null,
  ): Promise<PriceApprovalState> {
    const existing = await this.getState(planPriceId);
    if (existing) {
      throw new BadRequestException(
        `Approval state already exists for planPrice ${planPriceId}.`,
      );
    }

    const row = await this.prisma.priceApprovalRequest.create({
      data: {
        planPriceId,
        status: 'DRAFT',
        requestedBy: actorId,
        requestedAt: new Date(),
        version,
        effectiveDate,
        scheduledPublishAt,
      },
      include: {
        requestedByUser: { select: { id: true, email: true } },
      },
    });

    await this.auditLog.record({
      planPriceId,
      action: 'CREATE',
      actorId,
      oldValues: null,
      newValues: { status: 'DRAFT', version },
    });

    return {
      planPriceId: row.planPriceId,
      status: row.status as PriceApprovalStatus,
      requestedBy: row.requestedBy ?? null,
      approvedBy: row.approvedBy ?? null,
      requestedAt: row.requestedAt ?? null,
      approvedAt: row.approvedAt ?? null,
      rejectionReason: row.rejectionReason ?? null,
      effectiveDate: row.effectiveDate ?? null,
      scheduledPublishAt: row.scheduledPublishAt ?? null,
      publishedAt: row.publishedAt ?? null,
      version: row.version,
    };
  }

  async submitForApproval(
    planPriceId: string,
    actorId: string,
  ): Promise<PriceApprovalState> {
    const state = await this.getState(planPriceId);
    if (!state) {
      throw new NotFoundException(
        `No approval state for planPrice ${planPriceId}.`,
      );
    }
    if (state.status !== 'DRAFT') {
      throw new BadRequestException(
        `Only DRAFT prices can be submitted for approval (current: ${state.status}).`,
      );
    }

    return this.setState(planPriceId, {
      status: 'PENDING_APPROVAL',
      requestedBy: actorId,
      requestedAt: new Date(),
      approvedBy: null,
      approvedAt: null,
      rejectionReason: null,
    }).then((next) => {
      void this.auditLog.record({
        planPriceId,
        action: 'STATUS_CHANGE',
        actorId,
        oldValues: { status: 'DRAFT' },
        newValues: { status: 'PENDING_APPROVAL' },
      });
      return next;
    });
  }

  async approve(
    planPriceId: string,
    actorId: string,
  ): Promise<PriceApprovalState> {
    const state = await this.getState(planPriceId);
    if (!state) {
      throw new NotFoundException(
        `No approval state for planPrice ${planPriceId}.`,
      );
    }
    if (state.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(
        `Only PENDING_APPROVAL prices can be approved (current: ${state.status}).`,
      );
    }
    if (state.requestedBy === actorId) {
      throw new ForbiddenException(
        'The creator of a price cannot approve their own pricing change.',
      );
    }

    return this.setState(planPriceId, {
      status: 'APPROVED',
      approvedBy: actorId,
      approvedAt: new Date(),
    }).then((next) => {
      void this.auditLog.record({
        planPriceId,
        action: 'STATUS_CHANGE',
        actorId,
        oldValues: { status: 'PENDING_APPROVAL', approvedBy: null },
        newValues: { status: 'APPROVED', approvedBy: actorId },
      });
      return next;
    });
  }

  async reject(
    planPriceId: string,
    actorId: string,
    rejectionReason: string,
  ): Promise<PriceApprovalState> {
    const state = await this.getState(planPriceId);
    if (!state) {
      throw new NotFoundException(
        `No approval state for planPrice ${planPriceId}.`,
      );
    }
    if (state.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(
        `Only PENDING_APPROVAL prices can be rejected (current: ${state.status}).`,
      );
    }

    return this.setState(planPriceId, {
      status: 'DRAFT',
      approvedBy: null,
      approvedAt: null,
      rejectionReason,
    }).then((next) => {
      void this.auditLog.record({
        planPriceId,
        action: 'STATUS_CHANGE',
        actorId,
        oldValues: { status: 'PENDING_APPROVAL' },
        newValues: { status: 'DRAFT', rejectionReason },
      });
      return next;
    });
  }

  async publish(
    planPriceId: string,
    actorId: string,
  ): Promise<PriceApprovalState> {
    const state = await this.getState(planPriceId);
    if (!state) {
      throw new NotFoundException(
        `No approval state for planPrice ${planPriceId}.`,
      );
    }
    if (state.status !== 'APPROVED') {
      throw new BadRequestException(
        `Only APPROVED prices can be published (current: ${state.status}).`,
      );
    }

    return this.setState(planPriceId, {
      status: 'PUBLISHED',
      publishedAt: new Date(),
    }).then((next) => {
      void this.auditLog.record({
        planPriceId,
        action: 'PUBLISH',
        actorId,
        oldValues: { status: 'APPROVED' },
        newValues: { status: 'PUBLISHED' },
      });
      return next;
    });
  }

  async archive(
    planPriceId: string,
    actorId: string,
  ): Promise<PriceApprovalState> {
    const state = await this.getState(planPriceId);
    if (!state) {
      throw new NotFoundException(
        `No approval state for planPrice ${planPriceId}.`,
      );
    }
    if (state.status === 'ARCHIVED') {
      throw new BadRequestException('Price is already archived.');
    }

    return this.setState(planPriceId, {
      status: 'ARCHIVED',
    }).then((next) => {
      void this.auditLog.record({
        planPriceId,
        action: 'ARCHIVE',
        actorId,
        oldValues: { status: state.status },
        newValues: { status: 'ARCHIVED' },
      });
      return next;
    });
  }

  async getApprovalState(planPriceId: string): Promise<PriceApprovalState | null> {
    return this.getState(planPriceId);
  }

  async listPendingApprovals(): Promise<PriceApprovalState[]> {
    const rows = await this.prisma.priceApprovalRequest.findMany({
      where: { status: 'PENDING_APPROVAL' },
      orderBy: { requestedAt: 'desc' },
      include: {
        requestedByUser: { select: { id: true, email: true } },
      },
    });
    return rows.map((row: any) => ({
      planPriceId: row.planPriceId,
      status: row.status as PriceApprovalStatus,
      requestedBy: row.requestedBy ?? null,
      approvedBy: row.approvedBy ?? null,
      requestedAt: row.requestedAt ?? null,
      approvedAt: row.approvedAt ?? null,
      rejectionReason: row.rejectionReason ?? null,
      effectiveDate: row.effectiveDate ?? null,
      scheduledPublishAt: row.scheduledPublishAt ?? null,
      publishedAt: row.publishedAt ?? null,
      version: row.version,
    }));
  }

  async listByStatus(status: PriceApprovalStatus): Promise<PriceApprovalState[]> {
    const rows = await this.prisma.priceApprovalRequest.findMany({
      where: { status },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map((row: any) => ({
      planPriceId: row.planPriceId,
      status: row.status as PriceApprovalStatus,
      requestedBy: row.requestedBy ?? null,
      approvedBy: row.approvedBy ?? null,
      requestedAt: row.requestedAt ?? null,
      approvedAt: row.approvedAt ?? null,
      rejectionReason: row.rejectionReason ?? null,
      effectiveDate: row.effectiveDate ?? null,
      scheduledPublishAt: row.scheduledPublishAt ?? null,
      publishedAt: row.publishedAt ?? null,
      version: row.version,
    }));
  }

  async isPublished(planPriceId: string): Promise<boolean> {
    const state = await this.getState(planPriceId);
    return state?.status === 'PUBLISHED';
  }
}
