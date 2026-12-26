import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';
import { CustomerService } from '../mdm/customer.service.js';
import { CustomerOnboardingService } from '../onboarding/customer-onboarding.service.js';
import { CustomerHealthScoreService } from '../customer-success/customer-health-score.service.js';
import { SubscriptionService } from '../billing/subscription.service.js';

const STAGE_ORDER: Record<string, number> = {
  LEAD: 0,
  PROSPECT: 1,
  QUALIFIED: 2,
  DEMO: 3,
  NEGOTIATION: 4,
  CUSTOMER: 5,
  ONBOARDING: 6,
  ACTIVE: 7,
  RENEWAL: 8,
  RETAINED: 9,
};

@Injectable()
export class CustomerLifecycleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
    private readonly mdmCustomer: CustomerService,
    private readonly onboarding: CustomerOnboardingService,
    private readonly healthScore: CustomerHealthScoreService,
    private readonly subscription: SubscriptionService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async list(organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    return this.prisma.customerLifecycle.findMany({
      where: { organizationId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async get(id: string, organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    const record = await this.prisma.customerLifecycle.findUnique({
      where: { id },
    });
    if (!record) {
      throw new NotFoundException('Customer lifecycle not found.');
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
    const lifecycle = await this.prisma.customerLifecycle.create({
      data: {
        ...input,
        organizationId,
        createdBy,
      },
    });

    if (input.stage && STAGE_ORDER[input.stage] !== undefined) {
      await this.prisma.customerActivity.create({
        data: {
          organizationId,
          customerLifecycleId: lifecycle.id,
          activityType: 'stage_change',
          subject: `Stage set to ${input.stage}`,
          description: 'Lifecycle stage initialized on creation.',
          activityDate: new Date(),
          createdBy,
        },
      });
    }

    const mdmCustomerId = input.stage === 'CUSTOMER'
      ? (await this.mdmCustomer.create(organizationId, {
          name: input.name ?? input.customerName ?? 'Unknown Customer',
          email: input.email,
          phone: input.phone,
          address: input.address,
          taxId: input.taxId,
          category: input.classification,
          status: 'ACTIVE',
          notes: input.notes,
        } as Record<string, any>, createdBy)).id
      : undefined;

    const record = mdmCustomerId
      ? await this.prisma.customerLifecycle.update({
          where: { id: lifecycle.id },
          data: { customerId: mdmCustomerId },
        })
      : lifecycle;

    await this.audit.logLifecycleChange(createdBy, lifecycle.id, 'CUSTOMER_LIFECYCLE_CREATED', undefined, {
      stage: input.stage,
      organizationId,
      customerId: mdmCustomerId,
    });

    return record;
  }

  async updateStage(
    id: string,
    organizationId: string,
    stage: string,
    updatedBy: string,
  ) {
    await this.verifyMembership(organizationId, updatedBy);
    const existing = await this.prisma.customerLifecycle.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Customer lifecycle not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const fromStage = existing.stage;
    const toStage = stage;
    const convertedAt =
      toStage === 'CUSTOMER' && fromStage !== 'CUSTOMER'
        ? new Date()
        : existing.convertedAt;

    const record = await this.prisma.customerLifecycle.update({
      where: { id },
      data: {
        stage: toStage,
        convertedAt,
        convertedBy:
          convertedAt !== existing.convertedAt ? updatedBy : existing.convertedBy,
        updatedBy,
      },
    });

    if (toStage === 'CUSTOMER' && existing.customerId === null) {
      const mdmCustomer = await this.mdmCustomer.create(organizationId, {
        name: existing.customerId ? '' : `Customer ${existing.id}`,
        email: undefined,
        phone: undefined,
        address: undefined,
        taxId: undefined,
        category: existing.classification ?? undefined,
        status: 'ACTIVE',
        notes: existing.notes,
      } as Record<string, any>, updatedBy);
      await this.prisma.customerLifecycle.update({
        where: { id },
        data: { customerId: mdmCustomer.id },
      });
    }

    if (toStage === 'ONBOARDING') {
      await this.onboarding.create(organizationId, {
        customerLifecycleId: id,
        userId: existing.accountManagerId ?? updatedBy,
        currentStep: 1,
        completedSteps: [],
        skippedSteps: [],
        status: 'IN_PROGRESS',
      } as Record<string, any>, updatedBy);
    }

    if (toStage === 'ACTIVE') {
      await this.healthScore.calculate(id, organizationId, { score: 50 }, updatedBy);
    }

    await this.prisma.customerActivity.create({
      data: {
        organizationId,
        customerLifecycleId: id,
        activityType: 'stage_change',
        subject: `Stage changed from ${fromStage} to ${toStage}`,
        description: 'Lifecycle stage transition recorded.',
        activityDate: new Date(),
        createdBy: updatedBy,
      },
    });

    await this.audit.logLifecycleChange(updatedBy, id, 'CUSTOMER_LIFECYCLE_STAGE_CHANGED', {
      stage: fromStage,
    }, { stage: toStage });

    return record;
  }

  async advanceStage(
    id: string,
    organizationId: string,
    updatedBy: string,
  ) {
    await this.verifyMembership(organizationId, updatedBy);
    const existing = await this.prisma.customerLifecycle.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Customer lifecycle not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const currentOrder = STAGE_ORDER[existing.stage] ?? -1;
    const stages = Object.keys(STAGE_ORDER).filter(
      (s) => STAGE_ORDER[s] > currentOrder,
    );
    if (stages.length === 0) {
      throw new ConflictException('Lifecycle is already at final stage.');
    }

    const record = await this.updateStage(id, organizationId, stages[0], updatedBy);

    await this.audit.logLifecycleChange(updatedBy, id, 'CUSTOMER_LIFECYCLE_ADVANCED', {
      stage: existing.stage,
    }, { stage: stages[0] });

    return record;
  }

  async remove(id: string, organizationId: string, userId: string) {
    await this.verifyMembership(organizationId, userId);
    const existing = await this.prisma.customerLifecycle.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Customer lifecycle not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    await this.audit.logLifecycleChange(userId, id, 'CUSTOMER_LIFECYCLE_DELETED', {
      stage: existing.stage,
    }, undefined);

    return this.prisma.customerLifecycle.delete({ where: { id } });
  }
}
