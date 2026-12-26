import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';
import { CustomerAuditService } from '../../audit/customer-audit.service.js';

@Injectable()
export class CustomerNoteService {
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
    return this.prisma.customerNote.findMany({
      where: { customerLifecycleId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(id: string, organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
    const record = await this.prisma.customerNote.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundException('Customer note not found.');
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
    const record = await this.prisma.customerNote.create({
      data: { ...input, customerLifecycleId, organizationId, createdBy },
    });
    await this.audit.logCustomerNote(
      createdBy,
      record.id,
      'CUSTOMER_NOTE_CREATED',
      undefined,
      { title: input.title, content: input.content },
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
    const existing = await this.prisma.customerNote.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Customer note not found.');
    }
    const lifecycle = await this.prisma.customerLifecycle.findUnique({
      where: { id: existing.customerLifecycleId },
    });
    if (lifecycle.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    const record = await this.prisma.customerNote.update({
      where: { id },
      data: { ...input, updatedBy },
    });
    await this.audit.logCustomerNote(
      updatedBy,
      id,
      'CUSTOMER_NOTE_UPDATED',
      { title: existing.title, content: existing.content },
      { title: input.title, content: input.content },
    );
    return record;
  }

  async remove(id: string, organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
    const existing = await this.prisma.customerNote.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Customer note not found.');
    }
    const lifecycle = await this.prisma.customerLifecycle.findUnique({
      where: { id: existing.customerLifecycleId },
    });
    if (lifecycle.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    await this.audit.logCustomerNote(
      userId,
      id,
      'CUSTOMER_NOTE_DELETED',
      { title: existing.title },
      undefined,
    );
    return this.prisma.customerNote.delete({ where: { id } });
  }
}
