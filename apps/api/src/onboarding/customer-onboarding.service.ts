import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';

@Injectable()
export class CustomerOnboardingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async list(organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    return this.prisma.customerOnboarding.findMany({
      where: { organizationId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async get(id: string, organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    const record = await this.prisma.customerOnboarding.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundException('Customer onboarding not found.');
    }
    if (record.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return record;
  }

  async create(organizationId: string, input: Record<string, any>, createdBy: string) {
    await this.verifyMembership(organizationId, createdBy);
    const record = await this.prisma.customerOnboarding.create({
      data: { ...input, organizationId, createdBy },
    });
    await this.audit.logCustomerOnboarding(
      createdBy,
      record.id,
      'CUSTOMER_ONBOARDING_CREATED',
      undefined,
      { customerLifecycleId: input.customerLifecycleId, currentStep: input.currentStep },
    );
    return record;
  }

  async updateStep(
    id: string,
    organizationId: string,
    currentStep: number,
    completedSteps: any[],
    updatedBy: string,
  ) {
    await this.verifyMembership(organizationId, updatedBy);
    const existing = await this.prisma.customerOnboarding.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Customer onboarding not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    const steps = [...(existing.completedSteps as any[]), ...completedSteps];
    const status = steps.length >= 5 ? 'COMPLETED' : existing.status;
    const record = await this.prisma.customerOnboarding.update({
      where: { id },
      data: {
        currentStep,
        completedSteps: steps,
        status,
        completedAt: status === 'COMPLETED' ? new Date() : existing.completedAt,
        updatedBy,
      },
    });
    await this.audit.logCustomerOnboarding(
      updatedBy,
      id,
      'CUSTOMER_ONBOARDING_STEP_UPDATED',
      { currentStep: existing.currentStep, status: existing.status },
      { currentStep, status },
    );
    return record;
  }

  async remove(id: string, organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    const existing = await this.prisma.customerOnboarding.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Customer onboarding not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    await this.audit.logCustomerOnboarding(
      userId,
      id,
      'CUSTOMER_ONBOARDING_DELETED',
      { status: existing.status, currentStep: existing.currentStep },
      undefined,
    );
    return this.prisma.customerOnboarding.delete({ where: { id } });
  }
}
