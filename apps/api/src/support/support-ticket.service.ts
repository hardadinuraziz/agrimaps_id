import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';
import { SubscriptionService } from '../billing/subscription.service.js';

@Injectable()
export class SupportTicketService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
    private readonly subscription: SubscriptionService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async list(organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    return this.prisma.supportTicket.findMany({
      where: { organizationId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async get(id: string, organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    const record = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (record.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return record;
  }

  async create(organizationId: string, input: Record<string, any>, createdBy: string) {
    await this.verifyMembership(organizationId, createdBy);

    if (input.category === 'BILLING') {
      const sub = await this.subscription.getSubscription(createdBy, organizationId);
      if (!sub || sub.status === 'EXPIRED' || sub.status === 'CANCELLED') {
        throw new ConflictException('Active subscription required for billing support tickets.');
      }
    }

    const record = await this.prisma.supportTicket.create({
      data: { ...input, organizationId, createdBy },
    });

    await this.audit.logSupportTicket(
      createdBy,
      record.id,
      'SUPPORT_TICKET_CREATED',
      undefined,
      { subject: input.subject, category: input.category, priority: input.priority },
    );

    return record;
  }

  async update(
    id: string,
    organizationId: string,
    input: Record<string, any>,
    updatedBy: string,
  ) {
    await this.verifyMembership(organizationId, updatedBy);
    const existing = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return this.prisma.supportTicket.update({
      where: { id },
      data: { ...input, updatedBy },
    });
  }

  async remove(id: string, organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    const existing = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    await this.audit.logSupportTicket(
      userId,
      id,
      'SUPPORT_TICKET_DELETED',
      { status: existing.status, subject: existing.subject },
      undefined,
    );

    return this.prisma.supportTicket.delete({ where: { id } });
  }

  async assignTicket(
    id: string,
    organizationId: string,
    assigneeId: string,
    updatedBy: string,
  ) {
    await this.verifyMembership(organizationId, updatedBy);
    const existing = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    const result = await this.update(id, organizationId, { assigneeId }, updatedBy);
    await this.audit.logSupportTicket(
      updatedBy,
      id,
      'SUPPORT_TICKET_ASSIGNED',
      { assigneeId: existing.assigneeId },
      { assigneeId },
    );
    return result;
  }

  async resolveTicket(
    id: string,
    organizationId: string,
    updatedBy: string,
  ) {
    await this.verifyMembership(organizationId, updatedBy);
    const existing = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    const result = await this.update(id, organizationId, {
      status: 'RESOLVED',
      resolvedAt: new Date(),
    }, updatedBy);
    await this.audit.logSupportTicket(
      updatedBy,
      id,
      'SUPPORT_TICKET_RESOLVED',
      { status: existing.status },
      { status: 'RESOLVED', resolvedAt: new Date() },
    );
    return result;
  }

  async closeTicket(
    id: string,
    organizationId: string,
    updatedBy: string,
  ) {
    await this.verifyMembership(organizationId, updatedBy);
    const existing = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    const result = await this.update(id, organizationId, {
      status: 'CLOSED',
      closedAt: new Date(),
    }, updatedBy);
    await this.audit.logSupportTicket(
      updatedBy,
      id,
      'SUPPORT_TICKET_CLOSED',
      { status: existing.status },
      { status: 'CLOSED', closedAt: new Date() },
    );
    return result;
  }
}
