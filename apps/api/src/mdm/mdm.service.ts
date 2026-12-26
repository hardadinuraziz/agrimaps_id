import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

type Prisma = any;

export type MdmEntityKind =
  | 'customer'
  | 'unit-of-measure'
  | 'currency'
  | 'equipment'
  | 'material';

export type MdmRecord = {
  id: string;
  entityType: MdmEntityKind;
  data: Record<string, any>;
  createdAt: string;
  updatedAt: string;
};

export type ValidationResult = {
  valid: boolean;
  errors: Array<{ field: string; message: string }>;
  warnings: Array<{ field: string; message: string }>;
};

@Injectable()
export class MdmService {
  constructor(private readonly prisma: PrismaService) {}

  private modelFor(kind: MdmEntityKind): any {
    const map: Record<MdmEntityKind, string> = {
      customer: 'customer',
      'unit-of-measure': 'unitOfMeasure',
      currency: 'currency',
      equipment: 'equipment',
      material: 'material',
    };
    return (this.prisma as any)[map[kind]];
  }

  async list(kind: MdmEntityKind, organizationId: string) {
    const model = this.modelFor(kind);
    return model.findMany({
      where: { organizationId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async get(kind: MdmEntityKind, id: string, organizationId: string) {
    const model = this.modelFor(kind);
    const record = await model.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundException(`${kind} with id ${id} not found`);
    }
    if (record.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return record;
  }

  async create(
    kind: MdmEntityKind,
    organizationId: string,
    input: Record<string, any>,
    createdBy: string,
  ) {
    const model = this.modelFor(kind);
    const validation = this.validate(kind, input);
    if (!validation.valid) {
      throw new ConflictException(
        `Validation failed: ${validation.errors.map((e) => e.message).join(', ')}`,
      );
    }

    try {
      const record = await model.create({
        data: { ...input, organizationId, createdBy },
      });
      await this.recordLineage(
        organizationId,
        kind,
        record.id,
        'CREATED',
        createdBy,
      );
      await this.checkDuplicates(kind, organizationId, record.id, input);
      return record;
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(`A ${kind} with this unique value already exists.`);
      }
      throw error;
    }
  }

  async update(
    kind: MdmEntityKind,
    id: string,
    organizationId: string,
    input: Record<string, any>,
    updatedBy: string,
  ) {
    const model = this.modelFor(kind);
    const existing = await model.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`${kind} with id ${id} not found`);
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const validation = this.validate(kind, input);
    if (!validation.valid) {
      throw new ConflictException(
        `Validation failed: ${validation.errors.map((e) => e.message).join(', ')}`,
      );
    }

    try {
      const record = await model.update({
        where: { id },
        data: { ...input, updatedBy },
      });
      await this.recordLineage(
        organizationId,
        kind,
        id,
        'UPDATED',
        updatedBy,
      );
      await this.checkDuplicates(kind, organizationId, id, input);
      return record;
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(`A ${kind} with this unique value already exists.`);
      }
      throw error;
    }
  }

  async remove(kind: MdmEntityKind, id: string, organizationId: string) {
    const model = this.modelFor(kind);
    const existing = await model.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`${kind} with id ${id} not found`);
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    await model.delete({ where: { id } });
    await this.recordLineage(organizationId, kind, id, 'DELETED', undefined);
    return { id, entityType: kind };
  }

  private validate(kind: MdmEntityKind, input: Record<string, any>): ValidationResult {
    const errors: Array<{ field: string; message: string }> = [];
    const warnings: Array<{ field: string; message: string }> = [];

    const required: Record<MdmEntityKind, string[]> = {
      customer: ['name'],
      'unit-of-measure': ['code', 'name', 'type'],
      currency: ['code', 'name'],
      equipment: ['name'],
      material: ['name'],
    };

    for (const field of required[kind]) {
      if (!input[field] || String(input[field]).trim() === '') {
        errors.push({ field, message: `${field} is required.` });
      }
    }

    if (kind === 'currency' && input.minorUnits !== undefined) {
      if (typeof input.minorUnits !== 'number' || input.minorUnits < 0) {
        errors.push({
          field: 'minorUnits',
          message: 'minorUnits must be a non-negative integer.',
        });
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private async recordLineage(
    organizationId: string,
    entityType: MdmEntityKind,
    entityId: string,
    action: string,
    createdBy?: string,
  ) {
    await this.prisma.dataLineage.create({
      data: {
        organizationId,
        sourceEntityType: entityType,
        sourceEntityId: entityId,
        targetEntityType: 'MDM_GOVERNANCE',
        targetEntityId: action,
        relationshipType: action,
        createdBy,
      },
    });
  }

  private async checkDuplicates(
    kind: MdmEntityKind,
    organizationId: string,
    entityId: string,
    input: Record<string, any>,
  ) {
    const nameFields: Record<MdmEntityKind, string> = {
      customer: 'name',
      'unit-of-measure': 'name',
      currency: 'name',
      equipment: 'name',
      material: 'name',
    };
    const field = nameFields[kind];
    const nameValue = input[field];
    if (!nameValue) return;

    const model = this.modelFor(kind);
    const potential = await model.findMany({
      where: {
        organizationId,
        [field]: { equals: nameValue, mode: 'insensitive' },
        id: { not: entityId },
      },
      take: 5,
    });

    for (const dup of potential) {
      const existing = await this.prisma.duplicateRecord.findUnique({
        where: {
          organizationId_entityType_entityId: {
            organizationId,
            entityType: kind,
            entityId: dup.id,
          },
        },
      });
      if (!existing) {
        await this.prisma.duplicateRecord.create({
          data: {
            organizationId,
            entityType: kind,
            entityId: dup.id,
            duplicateOfId: entityId,
            matchConfidence: 0.95,
            status: 'PENDING',
          },
        });
        await this.prisma.dataQualityIssue.create({
          data: {
            organizationId,
            entityType: kind,
            entityId: dup.id,
            fieldName: field,
            issueType: 'DUPLICATE',
            severity: 'MEDIUM',
            description: `Potential duplicate detected for ${kind} "${nameValue}".`,
            status: 'OPEN',
          },
        });
      }
    }
  }

  async getDataQualityIssues(organizationId: string) {
    return this.prisma.dataQualityIssue.findMany({
      where: { organizationId },
      orderBy: { detectedAt: 'desc' },
      take: 100,
    });
  }

  async getDuplicateRecords(organizationId: string) {
    return this.prisma.duplicateRecord.findMany({
      where: { organizationId },
      orderBy: { detectedAt: 'desc' },
      take: 100,
    });
  }

  async getLineage(organizationId: string) {
    return this.prisma.dataLineage.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async createApprovalRequest(
    organizationId: string,
    requestType: string,
    entityType: string,
    entityId: string,
    proposedValues: Record<string, any>,
    currentValues: Record<string, any>,
    requestedBy: string,
  ) {
    return this.prisma.mdmApprovalRequest.create({
      data: {
        organizationId,
        requestType,
        entityType,
        entityId,
        proposedValues,
        currentValues,
        status: 'PENDING',
        requestedBy,
      },
    });
  }

  async listApprovalRequests(organizationId: string) {
    return this.prisma.mdmApprovalRequest.findMany({
      where: { organizationId },
      orderBy: { requestedAt: 'desc' },
      include: {
        requestedByUser: { select: { id: true, email: true, name: true } },
        approvedByUser: { select: { id: true, email: true, name: true } },
      },
    });
  }

  async decideApproval(
    organizationId: string,
    approvalId: string,
    status: 'APPROVED' | 'REJECTED',
    decidedBy: string,
    rejectionReason?: string,
  ) {
    const request = await this.prisma.mdmApprovalRequest.findUnique({
      where: { id: approvalId },
    });
    if (!request) {
      throw new NotFoundException('Approval request not found.');
    }
    if (request.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    if (request.status !== 'PENDING') {
      throw new ConflictException('Approval request already decided.');
    }

    return this.prisma.mdmApprovalRequest.update({
      where: { id: approvalId },
      data: {
        status,
        approvedBy: decidedBy,
        approvedAt: new Date(),
        rejectionReason,
      },
    });
  }
}
