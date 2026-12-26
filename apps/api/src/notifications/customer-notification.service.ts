import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';

@Injectable()
export class CustomerNotificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async list(userId: string, organizationId: string) {
    await this.verifyMembership(organizationId, userId);
    return this.prisma.customerNotification.findMany({
      where: { userId, organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(id: string, organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    const record = await this.prisma.customerNotification.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundException('Customer notification not found.');
    }
    if (record.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return record;
  }

  async create(
    organizationId: string,
    input: Record<string, any>,
    createdBy: string,
  ) {
    await this.verifyMembership(organizationId, createdBy);
    const record = await this.prisma.customerNotification.create({
      data: { ...input, organizationId },
    });
    await this.audit.logCustomerNotification(
      createdBy,
      record.id,
      'CUSTOMER_NOTIFICATION_CREATED',
      undefined,
      { title: input.title, type: input.type, userId: input.userId },
    );
    return record;
  }

  async markRead(
    id: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);
    const existing = await this.prisma.customerNotification.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Customer notification not found.');
    }
    if (existing.organizationId !== organizationId || existing.userId !== userId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    await this.audit.logCustomerNotification(
      userId,
      id,
      'CUSTOMER_NOTIFICATION_READ',
      { isRead: existing.isRead },
      { isRead: true, readAt: new Date() },
    );
    return this.prisma.customerNotification.update({
      where: { id },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async markAllRead(userId: string, organizationId: string) {
    await this.verifyMembership(organizationId, userId);
    return this.prisma.customerNotification.updateMany({
      where: { userId, organizationId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async remove(id: string, organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    const existing = await this.prisma.customerNotification.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Customer notification not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    await this.audit.logCustomerNotification(
      userId,
      id,
      'CUSTOMER_NOTIFICATION_DELETED',
      { title: existing.title, isRead: existing.isRead },
      undefined,
    );
    return this.prisma.customerNotification.delete({ where: { id } });
  }
}
