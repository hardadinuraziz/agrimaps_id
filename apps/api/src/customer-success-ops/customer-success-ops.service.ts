import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';
import {
  CreateCustomerSuccessPlanDto,
  UpdateCustomerSuccessPlanDto,
  CreateCustomerSuccessMilestoneDto,
  UpdateCustomerSuccessMilestoneDto,
  CreateCustomerSuccessTaskDto,
  UpdateCustomerSuccessTaskDto,
  CustomerSuccessTaskQueryDto,
} from './customer-success-ops.dto.js';

@Injectable()
export class CustomerSuccessOpsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async createPlan(
    organizationId: string,
    userId: string,
    dto: CreateCustomerSuccessPlanDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const lifecycle = await this.prisma.customerLifecycle.findUnique({
      where: { id: dto.customerLifecycleId },
    });
    if (!lifecycle) {
      throw new NotFoundException('Customer lifecycle not found.');
    }
    if (lifecycle.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const plan = await this.prisma.customerSuccessPlan.create({
      data: {
        organizationId,
        customerLifecycleId: dto.customerLifecycleId,
        title: dto.title,
        description: dto.description ?? null,
        startDate: new Date(dto.startDate),
        targetDate: dto.targetDate ? new Date(dto.targetDate) : null,
        createdBy: userId,
      },
    });

    await this.audit.log(
      userId,
      'CUSTOMER_SUCCESS_PLAN_CREATED',
      'CustomerSuccessPlan' as any,
      plan.id,
      undefined,
      { customerLifecycleId: dto.customerLifecycleId, title: dto.title },
    );

    return plan;
  }

  async listPlans(
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const plans = await this.prisma.customerSuccessPlan.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { milestones: true, tasks: true },
        },
      },
    });

    return plans.map((p: any) => ({
      id: p.id,
      organizationId: p.organizationId,
      customerLifecycleId: p.customerLifecycleId,
      title: p.title,
      description: p.description,
      status: p.status,
      startDate: p.startDate.toISOString(),
      targetDate: p.targetDate?.toISOString() ?? null,
      completedAt: p.completedAt?.toISOString() ?? null,
      createdBy: p.createdBy,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      milestoneCount: (p as any)._count?.milestones ?? 0,
      taskCount: (p as any)._count?.tasks ?? 0,
    }));
  }

  async getPlan(
    id: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const plan = await this.prisma.customerSuccessPlan.findUnique({
      where: { id },
      include: {
        _count: {
          select: { milestones: true, tasks: true },
        },
      },
    });
    if (!plan) {
      throw new NotFoundException('Customer success plan not found.');
    }
    if (plan.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    return {
      id: plan.id,
      organizationId: plan.organizationId,
      customerLifecycleId: plan.customerLifecycleId,
      title: plan.title,
      description: plan.description,
      status: plan.status,
      startDate: plan.startDate.toISOString(),
      targetDate: plan.targetDate?.toISOString() ?? null,
      completedAt: plan.completedAt?.toISOString() ?? null,
      createdBy: plan.createdBy,
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString(),
      milestoneCount: (plan as any)._count?.milestones ?? 0,
      taskCount: (plan as any)._count?.tasks ?? 0,
    };
  }

  async updatePlan(
    id: string,
    organizationId: string,
    userId: string,
    dto: UpdateCustomerSuccessPlanDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.customerSuccessPlan.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Customer success plan not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const data: Record<string, any> = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.description !== undefined) data.description = dto.description ?? null;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.targetDate !== undefined) data.targetDate = dto.targetDate ? new Date(dto.targetDate) : null;

    if (dto.status === 'COMPLETED' && !existing.completedAt) {
      data.completedAt = new Date();
    }

    const plan = await this.prisma.customerSuccessPlan.update({
      where: { id },
      data,
    });

    await this.audit.log(
      userId,
      'CUSTOMER_SUCCESS_PLAN_UPDATED',
      'CustomerSuccessPlan' as any,
      id,
      { title: existing.title },
      { title: dto.title },
    );

    return plan;
  }

  async deletePlan(
    id: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.customerSuccessPlan.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Customer success plan not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    await this.prisma.customerSuccessMilestone.deleteMany({
      where: { planId: id },
    });
    await this.prisma.customerSuccessTask.deleteMany({
      where: { planId: id },
    });
    await this.prisma.customerSuccessPlan.delete({ where: { id } });

    await this.audit.log(
      userId,
      'CUSTOMER_SUCCESS_PLAN_DELETED',
      'CustomerSuccessPlan' as any,
      id,
      { title: existing.title },
      undefined,
    );

    return { id };
  }

  async createMilestone(
    organizationId: string,
    userId: string,
    dto: CreateCustomerSuccessMilestoneDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const plan = await this.prisma.customerSuccessPlan.findUnique({
      where: { id: dto.planId },
    });
    if (!plan) {
      throw new NotFoundException('Customer success plan not found.');
    }
    if (plan.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const milestone = await this.prisma.customerSuccessMilestone.create({
      data: {
        planId: dto.planId,
        title: dto.title,
        description: dto.description ?? null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        sortOrder: dto.sortOrder ?? 0,
      },
    });

    await this.audit.log(
      userId,
      'CUSTOMER_SUCCESS_MILESTONE_CREATED',
      'CustomerSuccessMilestone' as any,
      milestone.id,
      undefined,
      { planId: dto.planId, title: dto.title },
    );

    return milestone;
  }

  async updateMilestone(
    id: string,
    organizationId: string,
    userId: string,
    dto: UpdateCustomerSuccessMilestoneDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.customerSuccessMilestone.findUnique({
      where: { id },
      include: { plan: true },
    });
    if (!existing) {
      throw new NotFoundException('Milestone not found.');
    }
    if (existing.plan.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const data: Record<string, any> = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.description !== undefined) data.description = dto.description ?? null;
    if (dto.dueDate !== undefined) data.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.sortOrder !== undefined) data.sortOrder = dto.sortOrder;

    if (dto.status === 'COMPLETED' && !existing.completedAt) {
      data.completedAt = new Date();
    }

    return this.prisma.customerSuccessMilestone.update({ where: { id }, data });
  }

  async createTask(
    organizationId: string,
    userId: string,
    dto: CreateCustomerSuccessTaskDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    if (dto.customerLifecycleId) {
      const lifecycle = await this.prisma.customerLifecycle.findUnique({
        where: { id: dto.customerLifecycleId },
      });
      if (!lifecycle || lifecycle.organizationId !== organizationId) {
        throw new ConflictException('Tenant isolation violation.');
      }
    }

    if (dto.planId) {
      const plan = await this.prisma.customerSuccessPlan.findUnique({
        where: { id: dto.planId },
      });
      if (!plan || plan.organizationId !== organizationId) {
        throw new ConflictException('Tenant isolation violation.');
      }
    }

    const task = await this.prisma.customerSuccessTask.create({
      data: {
        organizationId,
        planId: dto.planId ?? null,
        customerLifecycleId: dto.customerLifecycleId ?? null,
        title: dto.title,
        description: dto.description ?? null,
        taskType: dto.taskType ?? 'follow_up',
        priority: dto.priority ?? 'MEDIUM',
        assigneeId: dto.assigneeId ?? null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        createdBy: userId,
      },
    });

    await this.audit.log(
      userId,
      'CUSTOMER_SUCCESS_TASK_CREATED',
      'CustomerSuccessTask' as any,
      task.id,
      undefined,
      { title: dto.title, assigneeId: dto.assigneeId },
    );

    return task;
  }

  async listTasks(
    organizationId: string,
    userId: string,
    dto: CustomerSuccessTaskQueryDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const take = dto.take ?? 20;
    const skip = dto.skip ?? 0;

    const where: Record<string, any> = { organizationId };
    if (dto.status) {
      where.status = dto.status;
    }
    if (dto.priority) {
      where.priority = dto.priority;
    }

    const [tasks, total] = await Promise.all([
      this.prisma.customerSuccessTask.findMany({
        where,
        orderBy: [{ priority: 'desc' }, { dueDate: 'asc' }],
        take,
        skip,
      }),
      this.prisma.customerSuccessTask.count({ where }),
    ]);

    return {
      items: tasks.map((t: any) => ({
        id: t.id,
        organizationId: t.organizationId,
        planId: t.planId,
        customerLifecycleId: t.customerLifecycleId,
        title: t.title,
        description: t.description,
        taskType: t.taskType,
        status: t.status,
        priority: t.priority,
        assigneeId: t.assigneeId,
        assigneeName: null,
        dueDate: t.dueDate?.toISOString() ?? null,
        completedAt: t.completedAt?.toISOString() ?? null,
        completedBy: t.completedBy,
        createdBy: t.createdBy,
        createdAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
      })),
      total,
      take,
      skip,
    };
  }

  async updateTask(
    id: string,
    organizationId: string,
    userId: string,
    dto: UpdateCustomerSuccessTaskDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.customerSuccessTask.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Task not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const data: Record<string, any> = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.description !== undefined) data.description = dto.description ?? null;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.priority !== undefined) data.priority = dto.priority;
    if (dto.assigneeId !== undefined) data.assigneeId = dto.assigneeId;
    if (dto.dueDate !== undefined) data.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;

    if (dto.status === 'COMPLETED' && !existing.completedAt) {
      data.completedAt = new Date();
      data.completedBy = userId;
    }

    return this.prisma.customerSuccessTask.update({ where: { id }, data });
  }

  async deleteTask(
    id: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.customerSuccessTask.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Task not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    await this.prisma.customerSuccessTask.delete({ where: { id } });
    return { id };
  }

  async getOverdueTasks(
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const now = new Date();
    const tasks = await this.prisma.customerSuccessTask.findMany({
      where: {
        organizationId,
        status: { notIn: ['COMPLETED', 'CANCELLED'] },
        dueDate: { lt: now },
      },
      orderBy: { dueDate: 'asc' },
    });

    return tasks.map((t: any) => ({
      id: t.id,
      title: t.title,
      dueDate: t.dueDate?.toISOString() ?? null,
      priority: t.priority,
      assigneeId: t.assigneeId,
      customerLifecycleId: t.customerLifecycleId,
    }));
  }
}

