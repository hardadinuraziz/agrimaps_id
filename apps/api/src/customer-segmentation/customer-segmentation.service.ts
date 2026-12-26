import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';
import {
  CreateCustomerSegmentDto,
  UpdateCustomerSegmentDto,
  CustomerSegmentQueryDto,
} from './customer-segmentation.dto.js';

@Injectable()
export class CustomerSegmentationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async createSegment(
    organizationId: string,
    userId: string,
    dto: CreateCustomerSegmentDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const segment = await this.prisma.customerSegment.create({
      data: {
        organizationId,
        name: dto.name,
        description: dto.description ?? null,
        segmentType: dto.segmentType,
        rules: dto.rules,
        isActive: dto.isActive ?? true,
        createdBy: userId,
      },
    });

    await this.audit.log(
      userId,
      'CUSTOMER_SEGMENT_CREATED',
      'CustomerSegment',
      segment.id,
      undefined,
      { name: dto.name, segmentType: dto.segmentType },
    );

    return segment;
  }

  async listSegments(
    organizationId: string,
    userId: string,
    dto: CustomerSegmentQueryDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const take = dto.take ?? 20;
    const skip = dto.skip ?? 0;

    const where: Record<string, any> = { organizationId };
    if (dto.isActive !== undefined) {
      where.isActive = dto.isActive;
    }

    const [segments, total] = await Promise.all([
      this.prisma.customerSegment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip,
        include: {
          _count: { select: { memberships: true } },
        },
      }),
      this.prisma.customerSegment.count({ where }),
    ]);

    return {
      items: segments.map((s: (typeof segments)[number]) => ({
        id: s.id,
        organizationId: s.organizationId,
        name: s.name,
        description: s.description,
        segmentType: s.segmentType,
        rules: s.rules,
        isActive: s.isActive,
        createdBy: s.createdBy,
        createdAt: s.createdAt.toISOString(),
        updatedAt: s.updatedAt.toISOString(),
        memberCount: (s as any)._count?.memberships ?? 0,
      })),
      total,
      take,
      skip,
    };
  }

  async getSegment(
    id: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const segment = await this.prisma.customerSegment.findUnique({
      where: { id },
      include: {
        _count: { select: { memberships: true } },
      },
    });

    if (!segment) {
      throw new NotFoundException('Customer segment not found.');
    }
    if (segment.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    return {
      id: segment.id,
      organizationId: segment.organizationId,
      name: segment.name,
      description: segment.description,
      segmentType: segment.segmentType,
      rules: segment.rules,
      isActive: segment.isActive,
      createdBy: segment.createdBy,
      createdAt: segment.createdAt.toISOString(),
      updatedAt: segment.updatedAt.toISOString(),
      memberCount: (segment as any)._count?.memberships ?? 0,
    };
  }

  async updateSegment(
    id: string,
    organizationId: string,
    userId: string,
    dto: UpdateCustomerSegmentDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.customerSegment.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Customer segment not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const segment = await this.prisma.customerSegment.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description ?? null }),
        ...(dto.segmentType !== undefined && { segmentType: dto.segmentType }),
        ...(dto.rules !== undefined && { rules: dto.rules }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });

    await this.audit.log(
      userId,
      'CUSTOMER_SEGMENT_UPDATED',
      'CustomerSegment',
      id,
      { name: existing.name },
      { name: dto.name },
    );

    return segment;
  }

  async deleteSegment(
    id: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.customerSegment.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Customer segment not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    await this.prisma.customerSegmentMembership.deleteMany({
      where: { segmentId: id },
    });
    await this.prisma.customerSegment.delete({ where: { id } });

    await this.audit.log(
      userId,
      'CUSTOMER_SEGMENT_DELETED',
      'CustomerSegment',
      id,
      { name: existing.name },
      undefined,
    );

    return { id };
  }

  async evaluateSegmentMembership(
    segmentId: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const segment = await this.prisma.customerSegment.findUnique({
      where: { id: segmentId },
    });
    if (!segment) {
      throw new NotFoundException('Customer segment not found.');
    }
    if (segment.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const lifecycles = await this.prisma.customerLifecycle.findMany({
      where: { organizationId },
      include: {
        customerHealthScore: {
          orderBy: { lastCalculatedAt: 'desc' },
          take: 1,
        },
      },
    });

    const rules = segment.rules as any[];
    const members = lifecycles
      .map((lifecycle: any) => {
        const score =
          lifecycle.customerHealthScore?.[0]?.score ?? null;
        const matches = this.evaluateRules(lifecycle, score, rules);
        return { lifecycle, score, matches };
      })
      .filter((m: { matches: boolean; lifecycle: any; score: number | null }) => m.matches)
      .map((m: { matches: boolean; lifecycle: any; score: number | null }) => ({
        customerLifecycleId: m.lifecycle.id,
        stage: m.lifecycle.stage,
        score: m.score,
      }));

    // Upsert memberships for dynamic segments
    if (segment.segmentType === 'DYNAMIC') {
      const existingMemberships = await this.prisma.customerSegmentMembership.findMany({
        where: { segmentId },
      });
      const existingIds = new Set(existingMemberships.map((m: { customerLifecycleId: string }) => m.customerLifecycleId));
      const memberIds = new Set(members.map((m: { customerLifecycleId: string }) => m.customerLifecycleId));

      // Remove memberships that no longer match
      const toRemove = existingMemberships.filter((m: { customerLifecycleId: string }) => !memberIds.has(m.customerLifecycleId));
      if (toRemove.length > 0) {
        await this.prisma.customerSegmentMembership.deleteMany({
          where: { segmentId, customerLifecycleId: { in: toRemove.map((m: { customerLifecycleId: string }) => m.customerLifecycleId) } },
        });
      }

      // Add new memberships
      const toAdd = members.filter((m: { customerLifecycleId: string }) => !existingIds.has(m.customerLifecycleId));
      if (toAdd.length > 0) {
        await this.prisma.customerSegmentMembership.createMany({
          data: toAdd.map((m: (typeof toAdd)[number]) => ({
            segmentId,
            customerLifecycleId: m.customerLifecycleId,
            organizationId,
          })),
        });
      }
    }

    return {
      segmentId,
      segmentName: segment.name,
      memberCount: members.length,
      members,
    };
  }

  private evaluateRules(
    lifecycle: any,
    score: number | null,
    rules: any[],
  ): boolean {
    if (!rules || rules.length === 0) return true;

    return rules.every((rule) => {
      const fieldValue = this.getFieldValue(lifecycle, score, rule.field);
      return this.applyOperator(fieldValue, rule.operator, rule.value);
    });
  }

  private getFieldValue(lifecycle: any, score: number | null, field: string): any {
    switch (field) {
      case 'stage':
        return lifecycle.stage;
      case 'classification':
        return lifecycle.classification;
      case 'source':
        return lifecycle.source;
      case 'estimatedValueMinor':
        return lifecycle.estimatedValueMinor;
      case 'healthScore':
        return score;
      default:
        return lifecycle[field];
    }
  }

  private applyOperator(
    fieldValue: any,
    operator: string,
    ruleValue: any,
  ): boolean {
    switch (operator) {
      case 'EQUALS':
        return fieldValue === ruleValue;
      case 'NOT_EQUALS':
        return fieldValue !== ruleValue;
      case 'IN':
        return Array.isArray(ruleValue) && ruleValue.includes(fieldValue);
      case 'NOT_IN':
        return Array.isArray(ruleValue) && !ruleValue.includes(fieldValue);
      case 'GREATER_THAN':
        return typeof fieldValue === 'number' && fieldValue > Number(ruleValue);
      case 'LESS_THAN':
        return typeof fieldValue === 'number' && fieldValue < Number(ruleValue);
      case 'CONTAINS':
        return typeof fieldValue === 'string' && fieldValue.includes(String(ruleValue));
      default:
        return false;
    }
  }

  async getSegmentMemberships(
    segmentId: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const memberships = await this.prisma.customerSegmentMembership.findMany({
      where: { segmentId, organizationId },
      include: {
        customerLifecycle: {
          select: {
            id: true,
            stage: true,
            customerId: true,
          },
        },
      },
      orderBy: { matchedAt: 'desc' },
    });

    return memberships.map((m: any) => ({
      id: m.id,
      segmentId: m.segmentId,
      customerLifecycleId: m.customerLifecycleId,
      matchedAt: m.matchedAt.toISOString(),
      createdAt: m.createdAt.toISOString(),
      customerLifecycle: m.customerLifecycle,
    }));
  }
}

