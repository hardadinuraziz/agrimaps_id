import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CustomerAuditService } from '../audit/customer-audit.service.js';
import {
  CreateSLAPolicyDto,
  UpdateSLAPolicyDto,
  SLAPolicyQueryDto,
  CreateSLACalendarDto,
  SLAEventQueryDto,
  SLACalculationResult,
  SLAPerformanceMetrics,
} from './sla.dto.js';

@Injectable()
export class SLAPolicyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganizationAccessService,
    private readonly audit: CustomerAuditService,
  ) {}

  private async verifyMembership(organizationId: string, userId: string) {
    await this.access.requireMembership(organizationId, userId);
  }

  async createPolicy(
    organizationId: string,
    userId: string,
    dto: CreateSLAPolicyDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.slaPolicy.findFirst({
      where: {
        organizationId,
        category: dto.category,
        priority: dto.priority,
        isActive: true,
      },
    });
    if (existing) {
      throw new ConflictException(
        'An active SLA policy already exists for this category and priority.',
      );
    }

    const policy = await this.prisma.slaPolicy.create({
      data: {
        organizationId,
        name: dto.name,
        category: dto.category,
        priority: dto.priority,
        responseTimeMinutes: dto.responseTimeMinutes,
        resolutionTimeMinutes: dto.resolutionTimeMinutes,
        businessHoursOnly: dto.businessHoursOnly ?? true,
        isActive: dto.isActive ?? true,
        createdBy: userId,
      },
    });

    await this.audit.log(
      userId,
      'SLA_POLICY_CREATED',
      'SLAPolicy' as any,
      policy.id,
      undefined,
      { name: dto.name, category: dto.category, priority: dto.priority },
    );

    return policy;
  }

  async listPolicies(
    organizationId: string,
    userId: string,
    dto: SLAPolicyQueryDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const take = dto.take ?? 20;
    const skip = dto.skip ?? 0;

    const where: Record<string, any> = { organizationId };
    if (dto.isActive !== undefined) {
      where.isActive = dto.isActive;
    }

    const [policies, total] = await Promise.all([
      this.prisma.slaPolicy.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.slaPolicy.count({ where }),
    ]);

    return {
      items: policies.map((p: any) => ({
        id: p.id,
        organizationId: p.organizationId,
        name: p.name,
        category: p.category,
        priority: p.priority,
        responseTimeMinutes: p.responseTimeMinutes,
        resolutionTimeMinutes: p.resolutionTimeMinutes,
        businessHoursOnly: p.businessHoursOnly,
        isActive: p.isActive,
        createdBy: p.createdBy,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      })),
      total,
      take,
      skip,
    };
  }

  async getPolicy(
    id: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const policy = await this.prisma.slaPolicy.findUnique({ where: { id } });
    if (!policy) {
      throw new NotFoundException('SLA policy not found.');
    }
    if (policy.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    return policy;
  }

  async updatePolicy(
    id: string,
    organizationId: string,
    userId: string,
    dto: UpdateSLAPolicyDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.slaPolicy.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('SLA policy not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const policy = await this.prisma.slaPolicy.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.priority !== undefined && { priority: dto.priority }),
        ...(dto.responseTimeMinutes !== undefined && {
          responseTimeMinutes: dto.responseTimeMinutes,
        }),
        ...(dto.resolutionTimeMinutes !== undefined && {
          resolutionTimeMinutes: dto.resolutionTimeMinutes,
        }),
        ...(dto.businessHoursOnly !== undefined && {
          businessHoursOnly: dto.businessHoursOnly,
        }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });

    await this.audit.log(
      userId,
      'SLA_POLICY_UPDATED',
      'SLAPolicy' as any,
      id,
      { name: existing.name },
      { name: dto.name },
    );

    return policy;
  }

  async deletePolicy(
    id: string,
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const existing = await this.prisma.slaPolicy.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('SLA policy not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    await this.prisma.slaPolicy.delete({ where: { id } });

    await this.audit.log(
      userId,
      'SLA_POLICY_DELETED',
      'SLAPolicy' as any,
      id,
      { name: existing.name },
      undefined,
    );

    return { id };
  }

  async createCalendarEntry(
    organizationId: string,
    userId: string,
    dto: CreateSLACalendarDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const entry = await this.prisma.slaCalendar.create({
      data: {
        organizationId,
        name: dto.name,
        date: new Date(dto.date),
        isWorkingDay: dto.isWorkingDay,
        startTime: dto.startTime ?? null,
        endTime: dto.endTime ?? null,
        description: dto.description ?? null,
      },
    });

    await this.audit.log(
      userId,
      'SLA_CALENDAR_ENTRY_CREATED',
      'SLACalendar' as any,
      entry.id,
      undefined,
      { name: dto.name, date: dto.date, isWorkingDay: dto.isWorkingDay },
    );

    return entry;
  }

  async listCalendarEntries(
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const entries = await this.prisma.slaCalendar.findMany({
      where: { organizationId },
      orderBy: { date: 'asc' },
    });

    return entries.map((e: any) => ({
      id: e.id,
      organizationId: e.organizationId,
      name: e.name,
      date: e.date.toISOString(),
      isWorkingDay: e.isWorkingDay,
      startTime: e.startTime,
      endTime: e.endTime,
      description: e.description,
    }));
  }

  async getSLAForTicket(
    ticketId: string,
    organizationId: string,
    userId: string,
  ): Promise<SLACalculationResult> {
    await this.verifyMembership(organizationId, userId);

    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });
    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (ticket.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }

    const policy = await this.prisma.slaPolicy.findFirst({
      where: {
        organizationId,
        category: ticket.category,
        priority: ticket.priority,
        isActive: true,
      },
    });

    if (!policy) {
      return {
        responseDueAt: null,
        resolutionDueAt: null,
        isBreached: false,
        minutesToResponse: null,
        minutesToResolution: null,
      };
    }

    const now = new Date();
    const createdAt = ticket.createdAt;

    const responseDueAt = this.addMinutes(createdAt, policy.responseTimeMinutes);
    const resolutionDueAt = this.addMinutes(
      createdAt,
      policy.resolutionTimeMinutes,
    );

    const isBreached =
      ticket.status !== 'RESOLVED' &&
      ticket.status !== 'CLOSED' &&
      now > resolutionDueAt;

    const minutesToResponse = Math.max(
      0,
      responseDueAt.getTime() - now.getTime(),
    );
    const minutesToResolution = Math.max(
      0,
      resolutionDueAt.getTime() - now.getTime(),
    );

    return {
      responseDueAt: responseDueAt.toISOString(),
      resolutionDueAt: resolutionDueAt.toISOString(),
      isBreached,
      minutesToResponse: Math.round(minutesToResponse / (1000 * 60)),
      minutesToResolution: Math.round(minutesToResolution / (1000 * 60)),
    };
  }

  async detectSlaBreaches(
    organizationId: string,
    userId: string,
  ) {
    await this.verifyMembership(organizationId, userId);

    const now = new Date();

    const breachedTickets = await this.prisma.supportTicket.findMany({
      where: {
        organizationId,
        status: { notIn: ['RESOLVED', 'CLOSED'] },
      },
    });

    const results: Array<{
      ticketId: string;
      ticketNumber: string;
      category: string;
      priority: string;
      slaDueAt: string | null;
      isBreached: boolean;
      minutesOverdue: number | null;
    }> = [];

    for (const ticket of breachedTickets) {
      const policy = await this.prisma.slaPolicy.findFirst({
        where: {
          organizationId,
          category: ticket.category,
          priority: ticket.priority,
          isActive: true,
        },
      });

      if (!policy) continue;

      const resolutionDueAt = this.addMinutes(
        ticket.createdAt,
        policy.resolutionTimeMinutes,
      );

      if (now > resolutionDueAt) {
        results.push({
          ticketId: ticket.id,
          ticketNumber: ticket.ticketNumber,
          category: ticket.category,
          priority: ticket.priority,
          slaDueAt: resolutionDueAt.toISOString(),
          isBreached: true,
          minutesOverdue: Math.round(
            (now.getTime() - resolutionDueAt.getTime()) / (1000 * 60),
          ),
        });
      }
    }

    return results;
  }

  async getSlaPerformance(
    organizationId: string,
    userId: string,
  ): Promise<SLAPerformanceMetrics> {
    await this.verifyMembership(organizationId, userId);

    const tickets = await this.prisma.supportTicket.findMany({
      where: { organizationId },
    });

    const totalTickets = tickets.length;
    let resolvedWithinSLA = 0;
    let resolvedBeyondSLA = 0;
    let breachedTickets = 0;
    let totalResponseTimeMinutes = 0;
    let totalResolutionTimeMinutes = 0;
    let responseCount = 0;
    let resolutionCount = 0;

    const now = new Date();

    for (const ticket of tickets) {
      const policy = await this.prisma.slaPolicy.findFirst({
        where: {
          organizationId,
          category: ticket.category,
          priority: ticket.priority,
          isActive: true,
        },
      });

      if (!policy) continue;

      const resolutionDueAt = this.addMinutes(
        ticket.createdAt,
        policy.resolutionTimeMinutes,
      );

      if (ticket.status === 'RESOLVED' && ticket.resolvedAt) {
        resolutionCount++;
        const resolutionMinutes = Math.round(
          (ticket.resolvedAt.getTime() - ticket.createdAt.getTime()) /
            (1000 * 60),
        );
        totalResolutionTimeMinutes += resolutionMinutes;

        if (ticket.resolvedAt <= resolutionDueAt) {
          resolvedWithinSLA++;
        } else {
          resolvedBeyondSLA++;
        }
      } else if (ticket.status !== 'CLOSED' && now > resolutionDueAt) {
        breachedTickets++;
      }
    }

    const slaComplianceRate =
      resolvedWithinSLA + resolvedBeyondSLA > 0
        ? Math.round(
            (resolvedWithinSLA / (resolvedWithinSLA + resolvedBeyondSLA)) *
              100,
          )
        : 0;

    return {
      totalTickets,
      resolvedWithinSLA,
      resolvedBeyondSLA,
      breachedTickets,
      averageResponseTimeMinutes:
        responseCount > 0 ? Math.round(totalResponseTimeMinutes / responseCount) : 0,
      averageResolutionTimeMinutes:
        resolutionCount > 0 ? Math.round(totalResolutionTimeMinutes / resolutionCount) : 0,
      slaComplianceRate,
    };
  }

  async listSlaEvents(
    organizationId: string,
    userId: string,
    dto: SLAEventQueryDto,
  ) {
    await this.verifyMembership(organizationId, userId);

    const take = dto.take ?? 20;
    const skip = dto.skip ?? 0;

    const where: Record<string, any> = { organizationId };
    if (dto.eventType) {
      where.eventType = dto.eventType;
    }

    const [events, total] = await Promise.all([
      this.prisma.slaEvent.findMany({
        where,
        orderBy: { occurredAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.slaEvent.count({ where }),
    ]);

    return {
      items: events.map((e: any) => ({
        id: e.id,
        ticketId: e.ticketId,
        policyId: e.policyId,
        eventType: e.eventType,
        occurredAt: e.occurredAt.toISOString(),
        resolvedAt: e.resolvedAt?.toISOString() ?? null,
        minutesElapsed: e.minutesElapsed,
        escalatedToId: e.escalatedToId,
      })),
      total,
      take,
      skip,
    };
  }

  private addMinutes(date: Date, minutes: number): Date {
    return new Date(date.getTime() + minutes * 60 * 1000);
  }
}
