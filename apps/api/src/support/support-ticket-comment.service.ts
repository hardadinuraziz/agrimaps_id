import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';

const STAFF_ROLES = new Set(['ADMIN', 'BILLING_ADMIN', 'PLATFORM_SUPER_ADMIN']);

function isStaffRole(role: string | undefined): boolean {
  return STAFF_ROLES.has(role ?? '');
}

@Injectable()
export class SupportTicketCommentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  async list(
    ticketId: string,
    organizationId: string,
    userRole?: string,
  ) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });
    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (ticket.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    const where: Record<string, any> = { ticketId };
    if (!isStaffRole(userRole)) {
      where.isInternal = false;
    }
    return this.prisma.supportTicketComment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(
    ticketId: string,
    organizationId: string,
    input: Record<string, any>,
    createdBy: string,
    userRole?: string,
  ) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });
    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (ticket.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    const data: Record<string, any> = { ...input, ticketId, authorId: createdBy };
    if (!isStaffRole(userRole)) {
      data.isInternal = false;
    }
    const record = await this.prisma.supportTicketComment.create({ data });
    await this.audit.logSupportTicketComment(
      createdBy,
      record.id,
      'SUPPORT_TICKET_COMMENT_CREATED',
      undefined,
      { content: input.content, isInternal: data.isInternal },
    );
    return record;
  }

  async update(
    id: string,
    organizationId: string,
    input: Record<string, any>,
    updatedBy: string,
    userRole?: string,
  ) {
    const existing = await this.prisma.supportTicketComment.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Support ticket comment not found.');
    }
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: existing.ticketId },
    });
    if (ticket.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    if (existing.isInternal && !isStaffRole(userRole)) {
      throw new ConflictException('Cannot modify internal comments.');
    }
    const data: Record<string, any> = { ...input };
    if (!isStaffRole(userRole)) {
      data.isInternal = existing.isInternal;
    }
    const record = await this.prisma.supportTicketComment.update({
      where: { id },
      data,
    });
    await this.audit.logSupportTicketComment(
      updatedBy,
      id,
      'SUPPORT_TICKET_COMMENT_UPDATED',
      { content: existing.content, isInternal: existing.isInternal },
      { content: input.content, isInternal: record.isInternal },
    );
    return record;
  }

  async remove(id: string, organizationId: string, userRole?: string) {
    const existing = await this.prisma.supportTicketComment.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Support ticket comment not found.');
    }
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: existing.ticketId },
    });
    if (ticket.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    if (existing.isInternal && !isStaffRole(userRole)) {
      throw new ConflictException('Cannot delete internal comments.');
    }
    await this.audit.logSupportTicketComment(
      'system',
      id,
      'SUPPORT_TICKET_COMMENT_DELETED',
      { content: existing.content, isInternal: existing.isInternal },
      undefined,
    );
    return this.prisma.supportTicketComment.delete({ where: { id } });
  }
}
