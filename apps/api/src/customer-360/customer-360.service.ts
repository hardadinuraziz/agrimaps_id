import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';
import type { Customer360QueryDto, Customer360Data } from './customer-360.dto.js';

@Injectable()
export class Customer360Service {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async getCustomer360(
    customerLifecycleId: string,
    organizationId: string,
    userId: string,
    dto: Customer360QueryDto,
  ): Promise<Customer360Data> {
    await this.verifyMembership(organizationId, userId);

    const lifecycle = await this.prisma.customerLifecycle.findUnique({
      where: { id: customerLifecycleId },
    });
    if (!lifecycle) {
      throw new NotFoundException('Customer lifecycle not found.');
    }
    if (lifecycle.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const take = dto.take ?? 20;
    const skip = dto.skip ?? 0;

    const [
      activities,
      notes,
      followUps,
      tickets,
      onboarding,
      healthScores,
      documents,
      subscription,
      invoices,
      engagementEvents,
    ] = await Promise.all([
      this.prisma.customerActivity.findMany({
        where: { customerLifecycleId },
        orderBy: { activityDate: 'desc' },
        take,
        skip,
      }),
      this.prisma.customerNote.findMany({
        where: { customerLifecycleId },
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.customerFollowUp.findMany({
        where: { customerLifecycleId },
        orderBy: { dueDate: 'asc' },
        take,
        skip,
      }),
      this.prisma.supportTicket.findMany({
        where: { customerLifecycleId },
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.customerOnboarding.findFirst({
        where: { customerLifecycleId },
      }),
      this.prisma.customerHealthScore.findMany({
        where: { customerLifecycleId },
        orderBy: { lastCalculatedAt: 'desc' },
        take: 1,
      }),
      this.prisma.customerDocument.findMany({
        where: { customerLifecycleId },
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.subscription.findFirst({
        where: { organizationId },
      }),
      this.prisma.invoice.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      this.prisma.customerEngagementEvent.findMany({
        where: { customerLifecycleId },
        orderBy: { occurredAt: 'desc' },
        take,
        skip,
      }),
    ]);

    const canViewPrivate = await this.canViewPrivateNotes(organizationId, userId);

    return {
      customerLifecycle: lifecycle,
      activities: activities.map((a: any) => ({
        id: a.id,
        activityType: a.activityType,
        subject: a.subject,
        description: a.description,
        activityDate: a.activityDate.toISOString(),
        createdBy: a.createdBy,
        createdAt: a.createdAt.toISOString(),
      })),
      notes: notes
        .filter((n: any) => !n.isPrivate || canViewPrivate)
        .map((n: any) => ({
          id: n.id,
          title: n.title,
          content: n.content,
          isPrivate: n.isPrivate,
          createdBy: n.createdBy,
          createdAt: n.createdAt.toISOString(),
        })),
      followUps: followUps.map((f: any) => ({
        id: f.id,
        followUpType: f.followUpType,
        subject: f.subject,
        dueDate: f.dueDate.toISOString(),
        completedAt: f.completedAt?.toISOString() ?? null,
        status: f.status,
        notes: f.notes,
      })),
      tickets: tickets.map((t: any) => ({
        id: t.id,
        ticketNumber: t.ticketNumber,
        subject: t.subject,
        category: t.category,
        priority: t.priority,
        status: t.status,
        slaDueAt: t.slaDueAt?.toISOString() ?? null,
        resolvedAt: t.resolvedAt?.toISOString() ?? null,
      })),
      onboarding: onboarding
        ? {
            id: onboarding.id,
            currentStep: onboarding.currentStep,
            completedSteps: onboarding.completedSteps as string[],
            status: onboarding.status,
            startedAt: onboarding.startedAt.toISOString(),
            completedAt: onboarding.completedAt?.toISOString() ?? null,
          }
        : null,
      healthScore: healthScores[0]
        ? {
            id: healthScores[0].id,
            score: healthScores[0].score,
            level: healthScores[0].level,
            factors: healthScores[0].factors as Record<string, unknown>,
            lastCalculatedAt: healthScores[0].lastCalculatedAt.toISOString(),
          }
        : null,
      documents: documents.map((d: (typeof documents)[number]) => ({
        id: d.id,
        fileName: d.fileName,
        fileType: d.fileType,
        category: d.category,
        isPrivate: d.isPrivate,
        uploadedBy: d.uploadedBy,
        createdAt: d.createdAt.toISOString(),
      })),
      subscription: subscription
        ? {
            id: subscription.id,
            plan: subscription.plan,
            status: subscription.status,
            amount: subscription.amount,
            currency: subscription.currency,
          }
        : null,
      invoices: invoices.map((i: any) => ({
        id: i.id,
        status: i.status,
        amount: i.amount,
        currency: i.currency,
        dueDate: i.dueDate?.toISOString() ?? null,
      })),
      engagementEvents: engagementEvents.map((e: any) => ({
        id: e.id,
        eventType: e.eventType,
        eventData: e.eventData,
        occurredAt: e.occurredAt.toISOString(),
        source: e.source,
        createdAt: e.createdAt.toISOString(),
      })),
    };
  }

  private async canViewPrivateNotes(
    organizationId: string,
    userId: string,
  ): Promise<boolean> {
    try {
      const membership = await this.access.requireMembership(
        organizationId,
        userId,
      );
      return membership.role === 'OWNER' || membership.role === 'ADMIN';
    } catch {
      return false;
    }
  }

  async listCustomer360Summaries(
    organizationId: string,
    userId: string,
    dto: Customer360QueryDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const take = dto.take ?? 20;
    const skip = dto.skip ?? 0;

    const where: Record<string, any> = { organizationId };
    if (dto.stage) {
      where.stage = dto.stage;
    }

    const [lifecycles, total] = await Promise.all([
      this.prisma.customerLifecycle.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.customerLifecycle.count({ where }),
    ]);

    const canViewPrivate = await this.canViewPrivateNotes(organizationId, userId);

    return {
      items: lifecycles.map((l: any) => ({
        id: l.id,
        customerId: l.customerId,
        stage: l.stage,
        classification: l.classification,
        industry: l.industry,
        source: l.source,
        accountManagerId: l.accountManagerId,
        estimatedValueMinor: l.estimatedValueMinor,
        currency: l.currency,
        expectedCloseDate: l.expectedCloseDate?.toISOString() ?? null,
        createdAt: l.createdAt.toISOString(),
        updatedAt: l.updatedAt.toISOString(),
        canViewPrivate,
      })),
      total,
      take,
      skip,
    };
  }
}

