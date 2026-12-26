import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';

@Injectable()
export class CustomerHealthScoreService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async list(customerLifecycleId: string, organizationId: string, userId: string) {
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
    return this.prisma.customerHealthScore.findMany({
      where: { customerLifecycleId },
      orderBy: { lastCalculatedAt: 'desc' },
    });
  }

  async get(id: string, organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    const record = await this.prisma.customerHealthScore.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundException('Customer health score not found.');
    }
    const lifecycle = await this.prisma.customerLifecycle.findUnique({
      where: { id: record.customerLifecycleId },
    });
    if (lifecycle.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return record;
  }

  async calculate(
    customerLifecycleId: string,
    organizationId: string,
    input: Record<string, any>,
    calculatedBy: string,
  ) {
    await this.verifyMembership(organizationId, calculatedBy);
    const lifecycle = await this.prisma.customerLifecycle.findUnique({
      where: { id: customerLifecycleId },
    });
    if (!lifecycle) {
      throw new NotFoundException('Customer lifecycle not found.');
    }
    if (lifecycle.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    const score = Math.min(100, Math.max(0, Number(input.score ?? 0)));
    const level = score >= 80 ? 'HEALTHY' : score >= 50 ? 'AT_RISK' : 'CRITICAL';
    const record = await this.prisma.customerHealthScore.create({
      data: {
        customerLifecycleId,
        organizationId,
        score,
        level,
        factors: input.factors ?? {},
        calculatedBy,
      },
    });
    await this.audit.logCustomerHealthScore(
      calculatedBy,
      record.id,
      'CUSTOMER_HEALTH_SCORE_CALCULATED',
      undefined,
      { score, level, customerLifecycleId },
    );
    return record;
  }

  async remove(id: string, organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    const existing = await this.prisma.customerHealthScore.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Customer health score not found.');
    }
    const lifecycle = await this.prisma.customerLifecycle.findUnique({
      where: { id: existing.customerLifecycleId },
    });
    if (lifecycle.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    await this.audit.logCustomerHealthScore(
      userId,
      id,
      'CUSTOMER_HEALTH_SCORE_DELETED',
      { score: existing.score, level: existing.level },
      undefined,
    );
    return this.prisma.customerHealthScore.delete({ where: { id } });
  }
}
