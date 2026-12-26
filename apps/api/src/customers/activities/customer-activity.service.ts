import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';
import { CustomerAuditService } from '../../audit/customer-audit.service.js';

@Injectable()
export class CustomerActivityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  async list(customerLifecycleId: string, organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
    const lifecycle = await this.prisma.customerLifecycle.findUnique({
      where: { id: customerLifecycleId },
    });
    if (!lifecycle) {
      throw new NotFoundException('Customer lifecycle not found.');
    }
    if (lifecycle.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return this.prisma.customerActivity.findMany({
      where: { customerLifecycleId },
      orderBy: { activityDate: 'desc' },
    });
  }

  async get(id: string, organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
    const record = await this.prisma.customerActivity.findUnique({
      where: { id },
    });
    if (!record) {
      throw new NotFoundException('Customer activity not found.');
    }
    const lifecycle = await this.prisma.customerLifecycle.findUnique({
      where: { id: record.customerLifecycleId },
    });
    if (lifecycle.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return record;
  }

  async create(
    customerLifecycleId: string,
    organizationId: string,
    input: Record<string, any>,
    createdBy: string,
  ) {
    await this.access.requireMembership(organizationId, createdBy);
    const lifecycle = await this.prisma.customerLifecycle.findUnique({
      where: { id: customerLifecycleId },
    });
    if (!lifecycle) {
      throw new NotFoundException('Customer lifecycle not found.');
    }
    if (lifecycle.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    const record = await this.prisma.customerActivity.create({
      data: {
        ...input,
        customerLifecycleId,
        organizationId,
        createdBy,
      },
    });
    await this.audit.logCustomerActivity(
      createdBy,
      record.id,
      'CUSTOMER_ACTIVITY_CREATED',
      undefined,
      { activityType: input.activityType, subject: input.subject },
    );
    return record;
  }

  async update(
    id: string,
    organizationId: string,
    input: Record<string, any>,
    updatedBy: string,
  ) {
    await this.access.requireMembership(organizationId, updatedBy);
    const existing = await this.prisma.customerActivity.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Customer activity not found.');
    }
    const lifecycle = await this.prisma.customerLifecycle.findUnique({
      where: { id: existing.customerLifecycleId },
    });
    if (lifecycle.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    const record = await this.prisma.customerActivity.update({
      where: { id },
      data: { ...input, updatedBy },
    });
    await this.audit.logCustomerActivity(
      updatedBy,
      id,
      'CUSTOMER_ACTIVITY_UPDATED',
      { activityType: existing.activityType, subject: existing.subject },
      { activityType: input.activityType, subject: input.subject },
    );
    return record;
  }

  async remove(id: string, organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
    const existing = await this.prisma.customerActivity.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Customer activity not found.');
    }
    const lifecycle = await this.prisma.customerLifecycle.findUnique({
      where: { id: existing.customerLifecycleId },
    });
    if (lifecycle.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    await this.audit.logCustomerActivity(
      userId,
      id,
      'CUSTOMER_ACTIVITY_DELETED',
      { activityType: existing.activityType, subject: existing.subject },
      undefined,
    );
    return this.prisma.customerActivity.delete({ where: { id } });
  }
}
