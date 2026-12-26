import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PriceAuditLogService } from '../billing/price-audit-log.service.js';

export type PriceApprovalStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';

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
 * PriceApprovalService manages the pricing approval lifecycle:
 *
 *   DRAFT → PENDING_APPROVAL → APPROVED → PUBLISHED → ARCHIVED
 *
 * Rules enforced:
 * - Only DRAFT prices can be submitted for approval (→ PENDING_APPROVAL)
 * - Only PENDING_APPROVAL prices can be approved (→ APPROVED) or rejected (→ DRAFT)
 * - The creator of a pending price CANNOT approve their own price
 * - Only APPROVED prices can be published (→ PUBLISHED)
 * - PUBLISHED prices are immutable: any change creates a new DRAFT version
 * - Every state transition writes an audit log entry
 *
 * Phase 1 implementation uses an in-memory store keyed by planPriceId.
 * Production persistence requires the `price_approval_request` and
 * `price_audit_log` database tables (see migration proposal).
 */
@Injectable()
export class PriceApprovalService {
  private readonly states = new Map<string, PriceApprovalState>();
  private counter = 0;

  constructor(private readonly auditLog: PriceAuditLogService) {}

  private getState(planPriceId: string): PriceApprovalState {
    const state = this.states.get(planPriceId);
    if (!state) {
      throw new NotFoundException(`No approval state for planPrice ${planPriceId}.`);
    }
    return state;
  }

  private setState(planPriceId: string, state: PriceApprovalState): void {
    this.states.set(planPriceId, state);
  }

  /**
   * Initialise a new price as DRAFT.
   */
  initDraft(
    planPriceId: string,
    actorId: string,
    version: number,
    effectiveDate: Date | null = null,
    scheduledPublishAt: Date | null = null,
  ): PriceApprovalState {
    const state: PriceApprovalState = {
      planPriceId,
      status: 'DRAFT',
      requestedBy: actorId,
      approvedBy: null,
      requestedAt: new Date(),
      approvedAt: null,
      rejectionReason: null,
      effectiveDate,
      scheduledPublishAt,
      publishedAt: null,
      version,
    };
    this.setState(planPriceId, state);
    this.auditLog.record({
      planPriceId,
      action: 'CREATE',
      actorId,
      oldValues: null,
      newValues: { status: 'DRAFT', version },
    });
    return state;
  }

  /**
   * Submit a DRAFT price for approval (→ PENDING_APPROVAL).
   */
  submitForApproval(planPriceId: string, actorId: string): PriceApprovalState {
    const state = this.getState(planPriceId);
    if (state.status !== 'DRAFT') {
      throw new BadRequestException(
        `Only DRAFT prices can be submitted for approval (current: ${state.status}).`,
      );
    }

    const next: PriceApprovalState = {
      ...state,
      status: 'PENDING_APPROVAL',
      requestedBy: actorId,
      requestedAt: new Date(),
      approvedBy: null,
      approvedAt: null,
      rejectionReason: null,
    };
    this.setState(planPriceId, next);
    this.auditLog.record({
      planPriceId,
      action: 'STATUS_CHANGE',
      actorId,
      oldValues: { status: 'DRAFT' },
      newValues: { status: 'PENDING_APPROVAL' },
    });
    return next;
  }

  /**
   * Approve a PENDING_APPROVAL price (→ APPROVED).
   * The creator cannot approve their own price.
   */
  approve(planPriceId: string, actorId: string): PriceApprovalState {
    const state = this.getState(planPriceId);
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

    const next: PriceApprovalState = {
      ...state,
      status: 'APPROVED',
      approvedBy: actorId,
      approvedAt: new Date(),
    };
    this.setState(planPriceId, next);
    this.auditLog.record({
      planPriceId,
      action: 'STATUS_CHANGE',
      actorId,
      oldValues: { status: 'PENDING_APPROVAL', approvedBy: null },
      newValues: { status: 'APPROVED', approvedBy: actorId },
    });
    return next;
  }

  /**
   * Reject a PENDING_APPROVAL price (→ DRAFT).
   */
  reject(
    planPriceId: string,
    actorId: string,
    rejectionReason: string,
  ): PriceApprovalState {
    const state = this.getState(planPriceId);
    if (state.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(
        `Only PENDING_APPROVAL prices can be rejected (current: ${state.status}).`,
      );
    }

    const next: PriceApprovalState = {
      ...state,
      status: 'DRAFT',
      approvedBy: null,
      approvedAt: null,
      rejectionReason,
    };
    this.setState(planPriceId, next);
    this.auditLog.record({
      planPriceId,
      action: 'STATUS_CHANGE',
      actorId,
      oldValues: { status: 'PENDING_APPROVAL' },
      newValues: { status: 'DRAFT', rejectionReason },
    });
    return next;
  }

  /**
   * Publish an APPROVED price (→ PUBLISHED).
   */
  publish(planPriceId: string, actorId: string): PriceApprovalState {
    const state = this.getState(planPriceId);
    if (state.status !== 'APPROVED') {
      throw new BadRequestException(
        `Only APPROVED prices can be published (current: ${state.status}).`,
      );
    }

    const next: PriceApprovalState = {
      ...state,
      status: 'PUBLISHED',
      publishedAt: new Date(),
    };
    this.setState(planPriceId, next);
    this.auditLog.record({
      planPriceId,
      action: 'PUBLISH',
      actorId,
      oldValues: { status: 'APPROVED' },
      newValues: { status: 'PUBLISHED' },
    });
    return next;
  }

  /**
   * Archive a price (→ ARCHIVED).
   */
  archive(planPriceId: string, actorId: string): PriceApprovalState {
    const state = this.getState(planPriceId);
    if (state.status === 'ARCHIVED') {
      throw new BadRequestException('Price is already archived.');
    }

    const next: PriceApprovalState = {
      ...state,
      status: 'ARCHIVED',
    };
    this.setState(planPriceId, next);
    this.auditLog.record({
      planPriceId,
      action: 'ARCHIVE',
      actorId,
      oldValues: { status: state.status },
      newValues: { status: 'ARCHIVED' },
    });
    return next;
  }

  /**
   * Check whether a price is PUBLISHED (immutable).
   */
  isPublished(planPriceId: string): boolean {
    try {
      return this.getState(planPriceId).status === 'PUBLISHED';
    } catch {
      return false;
    }
  }

  /**
   * Get the current approval state for a planPrice.
   */
  getApprovalState(planPriceId: string): PriceApprovalState | null {
    try {
      return this.getState(planPriceId);
    } catch {
      return null;
    }
  }

  /**
   * List all prices in a given status.
   */
  listByStatus(status: PriceApprovalStatus): PriceApprovalState[] {
    return Array.from(this.states.values()).filter((s) => s.status === status);
  }

  /**
   * List all pending approvals (PENDING_APPROVAL).
   */
  listPendingApprovals(): PriceApprovalState[] {
    return this.listByStatus('PENDING_APPROVAL');
  }
}
