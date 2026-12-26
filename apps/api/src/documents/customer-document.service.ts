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
export class CustomerDocumentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  async list(
    customerLifecycleId: string | null,
    organizationId: string,
    userId: string,
    userRole?: string,
  ) {
    const where: Record<string, any> = { organizationId };
    if (customerLifecycleId) {
      where.customerLifecycleId = customerLifecycleId;
    }
    if (!isStaffRole(userRole)) {
      where.OR = [
        { isPrivate: false },
        { uploadedBy: userId },
      ];
    }
    return this.prisma.customerDocument.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(
    id: string,
    organizationId: string,
    userId: string,
    userRole?: string,
  ) {
    const record = await this.prisma.customerDocument.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundException('Customer document not found.');
    }
    if (record.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    if (record.isPrivate && !isStaffRole(userRole) && record.uploadedBy !== userId) {
      throw new ConflictException('Access denied to private document.');
    }
    return record;
  }

  async create(
    organizationId: string,
    input: Record<string, any>,
    uploadedBy: string,
    userRole?: string,
  ) {
    await this.access.requireMembership(organizationId, uploadedBy);
    const data: Record<string, any> = { ...input, organizationId, uploadedBy };
    if (!isStaffRole(userRole)) {
      data.isPrivate = false;
    }
    const record = await this.prisma.customerDocument.create({
      data,
    });
    await this.audit.logCustomerDocument(
      uploadedBy,
      record.id,
      'CUSTOMER_DOCUMENT_CREATED',
      undefined,
      { fileName: input.fileName, category: input.category, isPrivate: data.isPrivate },
    );
    return record;
  }

  async download(
    id: string,
    organizationId: string,
    userId: string,
    userRole?: string,
  ) {
    const existing = await this.prisma.customerDocument.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Customer document not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    if (existing.isPrivate && !isStaffRole(userRole) && existing.uploadedBy !== userId) {
      throw new ConflictException('Access denied to private document.');
    }
    return this.prisma.customerDocument.update({
      where: { id },
      data: { downloadedAt: new Date(), downloadedBy: userId },
    });
  }

  async remove(
    id: string,
    organizationId: string,
    userId: string,
    userRole?: string,
  ) {
    await this.access.requireMembership(organizationId, userId);
    const existing = await this.prisma.customerDocument.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Customer document not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    if (!isStaffRole(userRole) && existing.uploadedBy !== userId) {
      throw new ConflictException('Can only delete your own documents.');
    }
    await this.audit.logCustomerDocument(
      userId,
      id,
      'CUSTOMER_DOCUMENT_DELETED',
      { fileName: existing.fileName, isPrivate: existing.isPrivate },
      undefined,
    );
    return this.prisma.customerDocument.delete({ where: { id } });
  }
}
