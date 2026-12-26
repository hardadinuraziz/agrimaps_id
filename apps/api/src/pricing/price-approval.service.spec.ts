import { beforeEach, describe, expect, it } from 'vitest';
import { ForbiddenException, BadRequestException, NotFoundException } from '@nestjs/common';
import { PriceApprovalService } from './price-approval.service.js';
import { PriceAuditLogService } from '../billing/price-audit-log.service.js';

describe('PriceApprovalService - approval lifecycle', () => {
  let service: PriceApprovalService;
  let auditLog: PriceAuditLogService;
  const planPriceId = 'price_123';
  const actorA = 'user_a'; // Billing Admin who creates
  const actorB = 'user_b'; // Super Admin who approves

  beforeEach(() => {
    auditLog = new PriceAuditLogService();
    service = new PriceApprovalService(auditLog);
  });

  describe('initDraft', () => {
    it('should initialise a price as DRAFT', () => {
      const state = service.initDraft(planPriceId, actorA, 1);
      expect(state.status).toBe('DRAFT');
      expect(state.requestedBy).toBe(actorA);
      expect(state.approvedBy).toBeNull();
      expect(state.version).toBe(1);
    });

    it('should record a CREATE audit log entry', () => {
      service.initDraft(planPriceId, actorA, 1);
      const logs = auditLog.listForPlanPrice(planPriceId);
      expect(logs).toHaveLength(1);
      expect(logs[0].action).toBe('CREATE');
      expect(logs[0].actorId).toBe(actorA);
    });
  });

  describe('submitForApproval', () => {
    it('should transition DRAFT → PENDING_APPROVAL', () => {
      service.initDraft(planPriceId, actorA, 1);
      const state = service.submitForApproval(planPriceId, actorA);
      expect(state.status).toBe('PENDING_APPROVAL');
    });

    it('should throw if price is not DRAFT', () => {
      service.initDraft(planPriceId, actorA, 1);
      service.submitForApproval(planPriceId, actorA);
      expect(() => service.submitForApproval(planPriceId, actorA)).toThrow(
        BadRequestException,
      );
    });

    it('should record a STATUS_CHANGE audit log entry', () => {
      service.initDraft(planPriceId, actorA, 1);
      service.submitForApproval(planPriceId, actorA);
      const logs = auditLog.listForPlanPrice(planPriceId);
      expect(logs).toHaveLength(2);
      expect(logs[1].action).toBe('STATUS_CHANGE');
      expect(logs[1].newValues).toMatchObject({ status: 'PENDING_APPROVAL' });
    });

    it('should throw if planPrice does not exist', () => {
      expect(() => service.submitForApproval('nonexistent', actorA)).toThrow(
        NotFoundException,
      );
    });
  });

  describe('approve', () => {
    it('should transition PENDING_APPROVAL → APPROVED by a different user', () => {
      service.initDraft(planPriceId, actorA, 1);
      service.submitForApproval(planPriceId, actorA);
      const state = service.approve(planPriceId, actorB);
      expect(state.status).toBe('APPROVED');
      expect(state.approvedBy).toBe(actorB);
    });

    it('should throw if creator tries to approve their own price', () => {
      service.initDraft(planPriceId, actorA, 1);
      service.submitForApproval(planPriceId, actorA);
      expect(() => service.approve(planPriceId, actorA)).toThrow(
        ForbiddenException,
      );
    });

    it('should throw if price is not PENDING_APPROVAL', () => {
      service.initDraft(planPriceId, actorA, 1);
      expect(() => service.approve(planPriceId, actorB)).toThrow(
        BadRequestException,
      );
    });

    it('should record an audit log entry with approver', () => {
      service.initDraft(planPriceId, actorA, 1);
      service.submitForApproval(planPriceId, actorA);
      service.approve(planPriceId, actorB);
      const logs = auditLog.listForPlanPrice(planPriceId);
      const approveLog = logs.find((l) => l.newValues?.status === 'APPROVED');
      expect(approveLog).toBeDefined();
      expect(approveLog!.newValues!.approvedBy).toBe(actorB);
    });
  });

  describe('reject', () => {
    it('should transition PENDING_APPROVAL → DRAFT', () => {
      service.initDraft(planPriceId, actorA, 1);
      service.submitForApproval(planPriceId, actorA);
      const state = service.reject(planPriceId, actorB, 'Needs review');
      expect(state.status).toBe('DRAFT');
      expect(state.rejectionReason).toBe('Needs review');
    });

    it('should throw if price is not PENDING_APPROVAL', () => {
      service.initDraft(planPriceId, actorA, 1);
      expect(() => service.reject(planPriceId, actorB, 'No')).toThrow(
        BadRequestException,
      );
    });

    it('should record a rejection audit log entry', () => {
      service.initDraft(planPriceId, actorA, 1);
      service.submitForApproval(planPriceId, actorA);
      service.reject(planPriceId, actorB, 'Too expensive');
      const logs = auditLog.listForPlanPrice(planPriceId);
      const rejectLog = logs.find((l) => l.newValues?.status === 'DRAFT' && l.newValues?.rejectionReason);
      expect(rejectLog).toBeDefined();
      expect(rejectLog!.newValues!.rejectionReason).toBe('Too expensive');
    });
  });

  describe('publish', () => {
    it('should transition APPROVED → PUBLISHED', () => {
      service.initDraft(planPriceId, actorA, 1);
      service.submitForApproval(planPriceId, actorA);
      service.approve(planPriceId, actorB);
      const state = service.publish(planPriceId, actorB);
      expect(state.status).toBe('PUBLISHED');
    });

    it('should throw if price is not APPROVED', () => {
      service.initDraft(planPriceId, actorA, 1);
      expect(() => service.publish(planPriceId, actorB)).toThrow(
        BadRequestException,
      );
    });

    it('should throw if price is already PUBLISHED (immutability)', () => {
      service.initDraft(planPriceId, actorA, 1);
      service.submitForApproval(planPriceId, actorA);
      service.approve(planPriceId, actorB);
      service.publish(planPriceId, actorB);
      expect(() => service.publish(planPriceId, actorB)).toThrow(
        BadRequestException,
      );
    });

    it('should record a PUBLISH audit log entry', () => {
      service.initDraft(planPriceId, actorA, 1);
      service.submitForApproval(planPriceId, actorA);
      service.approve(planPriceId, actorB);
      service.publish(planPriceId, actorB);
      const logs = auditLog.listForPlanPrice(planPriceId);
      const publishLog = logs.find((l) => l.action === 'PUBLISH');
      expect(publishLog).toBeDefined();
    });
  });

  describe('archive', () => {
    it('should transition any status → ARCHIVED', () => {
      service.initDraft(planPriceId, actorA, 1);
      const state = service.archive(planPriceId, actorA);
      expect(state.status).toBe('ARCHIVED');
    });

    it('should throw if already ARCHIVED', () => {
      service.initDraft(planPriceId, actorA, 1);
      service.archive(planPriceId, actorA);
      expect(() => service.archive(planPriceId, actorA)).toThrow(
        BadRequestException,
      );
    });

    it('should record an ARCHIVE audit log entry', () => {
      service.initDraft(planPriceId, actorA, 1);
      service.archive(planPriceId, actorA);
      const logs = auditLog.listForPlanPrice(planPriceId);
      const archiveLog = logs.find((l) => l.action === 'ARCHIVE');
      expect(archiveLog).toBeDefined();
      expect(archiveLog!.newValues!.status).toBe('ARCHIVED');
    });
  });

  describe('listPendingApprovals', () => {
    it('should return only PENDING_APPROVAL prices', () => {
      service.initDraft('price_1', actorA, 1);
      service.initDraft('price_2', actorA, 1);
      service.submitForApproval('price_1', actorA);
      // price_2 stays DRAFT

      const pending = service.listPendingApprovals();
      expect(pending).toHaveLength(1);
      expect(pending[0].planPriceId).toBe('price_1');
    });
  });

  describe('isPublished', () => {
    it('should return true for PUBLISHED prices', () => {
      service.initDraft(planPriceId, actorA, 1);
      service.submitForApproval(planPriceId, actorA);
      service.approve(planPriceId, actorB);
      service.publish(planPriceId, actorB);
      expect(service.isPublished(planPriceId)).toBe(true);
    });

    it('should return false for non-PUBLISHED prices', () => {
      service.initDraft(planPriceId, actorA, 1);
      expect(service.isPublished(planPriceId)).toBe(false);
    });

    it('should return false for unknown prices', () => {
      expect(service.isPublished('nonexistent')).toBe(false);
    });
  });

  describe('full lifecycle', () => {
    it('should complete DRAFT → PENDING_APPROVAL → APPROVED → PUBLISHED → ARCHIVED', () => {
      // Create draft
      const draft = service.initDraft(planPriceId, actorA, 1);
      expect(draft.status).toBe('DRAFT');

      // Submit for approval
      const pending = service.submitForApproval(planPriceId, actorA);
      expect(pending.status).toBe('PENDING_APPROVAL');

      // Approve (different user)
      const approved = service.approve(planPriceId, actorB);
      expect(approved.status).toBe('APPROVED');

      // Publish
      const published = service.publish(planPriceId, actorB);
      expect(published.status).toBe('PUBLISHED');

      // Immutable - can't republish
      expect(() => service.publish(planPriceId, actorB)).toThrow(
        BadRequestException,
      );

      // Archive
      const archived = service.archive(planPriceId, actorB);
      expect(archived.status).toBe('ARCHIVED');

      // Verify all 5 audit log entries
      const logs = auditLog.listForPlanPrice(planPriceId);
      expect(logs).toHaveLength(5);
      const actions = logs.map((l) => l.action).sort();
      expect(actions).toEqual([
        'ARCHIVE', 'CREATE', 'PUBLISH', 'STATUS_CHANGE', 'STATUS_CHANGE',
      ]);
    });
  });
});
