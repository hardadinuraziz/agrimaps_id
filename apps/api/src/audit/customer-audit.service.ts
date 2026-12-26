import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export type AuditEntityType =
  | 'CustomerLifecycle'
  | 'CustomerActivity'
  | 'CustomerNote'
  | 'CustomerFollowUp'
  | 'SupportTicket'
  | 'SupportTicketComment'
  | 'CustomerOnboarding'
  | 'CustomerHealthScore'
  | 'CustomerDocument'
  | 'CustomerNotification'
  | 'OrganizationProfile'
  | 'OrganizationDepartment'
  | 'CustomerIntelligenceSnapshot'
  | 'CustomerSegment';

@Injectable()
export class CustomerAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(
    actorId: string,
    action: string,
    entityType: AuditEntityType,
    entityId: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
  ) {
    return this.prisma.administratorAuditLog.create({
      data: {
        actorId,
        action,
        entityType,
        entityId,
        oldValues: oldValues ?? {},
        newValues: newValues ?? {},
      },
    });
  }

  async logLifecycleChange(
    actorId: string,
    lifecycleId: string,
    action: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
  ) {
    return this.log(actorId, action, 'CustomerLifecycle', lifecycleId, oldValues, newValues);
  }

  async logSupportTicket(
    actorId: string,
    ticketId: string,
    action: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
  ) {
    return this.log(actorId, action, 'SupportTicket', ticketId, oldValues, newValues);
  }

  async logCustomerDocument(
    actorId: string,
    documentId: string,
    action: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
  ) {
    return this.log(actorId, action, 'CustomerDocument', documentId, oldValues, newValues);
  }

  async logOrganizationProfile(
    actorId: string,
    profileId: string,
    action: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
  ) {
    return this.log(actorId, action, 'OrganizationProfile', profileId, oldValues, newValues);
  }

  async logCustomerActivity(
    actorId: string,
    activityId: string,
    action: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
  ) {
    return this.log(actorId, action, 'CustomerActivity', activityId, oldValues, newValues);
  }

  async logCustomerNote(
    actorId: string,
    noteId: string,
    action: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
  ) {
    return this.log(actorId, action, 'CustomerNote', noteId, oldValues, newValues);
  }

  async logCustomerFollowUp(
    actorId: string,
    followUpId: string,
    action: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
  ) {
    return this.log(actorId, action, 'CustomerFollowUp', followUpId, oldValues, newValues);
  }

  async logCustomerOnboarding(
    actorId: string,
    onboardingId: string,
    action: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
  ) {
    return this.log(actorId, action, 'CustomerOnboarding', onboardingId, oldValues, newValues);
  }

  async logCustomerHealthScore(
    actorId: string,
    healthScoreId: string,
    action: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
  ) {
    return this.log(actorId, action, 'CustomerHealthScore', healthScoreId, oldValues, newValues);
  }

  async logCustomerNotification(
    actorId: string,
    notificationId: string,
    action: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
  ) {
    return this.log(actorId, action, 'CustomerNotification', notificationId, oldValues, newValues);
  }

  async logSupportTicketComment(
    actorId: string,
    commentId: string,
    action: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
  ) {
    return this.log(
      actorId,
      action,
      'SupportTicketComment',
      commentId,
      oldValues,
      newValues,
    );
  }

  async logOrganizationDepartment(
    actorId: string,
    departmentId: string,
    action: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>,
  ) {
    return this.log(
      actorId,
      action,
      'OrganizationDepartment',
      departmentId,
      oldValues,
      newValues,
    );
  }
}
