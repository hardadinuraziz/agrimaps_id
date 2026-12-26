import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface CreateTraceabilityBatchDto {
  cropCycleId?: string;
  batchCode: string;
  productName: string;
  quantity?: number;
  unit?: string;
  status?: string;
}

export interface UpdateTraceabilityBatchDto {
  cropCycleId?: string;
  batchCode?: string;
  productName?: string;
  quantity?: number;
  unit?: string;
  status?: string;
}

export interface CreateTraceabilityEventDto {
  eventType: string;
  location?: string;
  actorId?: string;
  notes?: string;
  evidenceUrl?: string;
  metadata?: any;
}

export interface TraceabilityFilters {
  organizationId: string;
  cropCycleId?: string;
  status?: string;
  startDate?: string | Date;
  endDate?: string | Date;
  page?: number;
  limit?: number;
}

const VALID_STATUSES = [
  'PLANTED',
  'GROWING',
  'HARVESTED',
  'PROCESSED',
  'SHIPPED',
  'DELIVERED',
];

@Injectable()
export class TraceabilityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async createBatch(dto: CreateTraceabilityBatchDto, userId: string) {
    if (dto.cropCycleId) {
      const cropCycle = await this.prisma.cropCycle.findUnique({
        where: { id: dto.cropCycleId },
      });

      if (!cropCycle) {
        throw new BadRequestException('Invalid crop cycle.');
      }

      await this.organizationAccess.requireMembership(
        cropCycle.organizationId,
        userId,
      );
    }

    if (dto.status && !VALID_STATUSES.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid status. Valid statuses: ${VALID_STATUSES.join(', ')}`,
      );
    }

    return this.prisma.traceabilityBatch.create({
      data: {
        cropCycleId: dto.cropCycleId ?? null,
        batchCode: dto.batchCode,
        productName: dto.productName,
        quantity: dto.quantity ?? null,
        unit: dto.unit ?? null,
        status: dto.status ?? 'PLANTED',
      },
    });
  }

  async listBatches(filters: TraceabilityFilters, userId: string) {
    await this.organizationAccess.requireMembership(
      filters.organizationId,
      userId,
    );

    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: any = {};

    if (filters.cropCycleId) {
      where.cropCycleId = filters.cropCycleId;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate) where.createdAt.gte = new Date(filters.startDate);
      if (filters.endDate) where.createdAt.lte = new Date(filters.endDate);
    }

    const [batches, total] = await this.prisma.$transaction(async (tx) => {
      const [batches, total] = await Promise.all([
        tx.traceabilityBatch.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          include: {
            cropCycle: {
              select: { id: true, name: true, fieldId: true },
            },
            events: {
              orderBy: { timestamp: 'desc' },
              take: 10,
            },
          },
        }),
        tx.traceabilityBatch.count({ where }),
      ]);
      return [batches, total];
    });

    return {
      batches,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getBatch(batchId: string, userId: string) {
    const batch = await this.prisma.traceabilityBatch.findUnique({
      where: { id: batchId },
      include: {
        cropCycle: true,
        events: {
          orderBy: { timestamp: 'desc' },
        },
      },
    });

    if (!batch) {
      throw new NotFoundException('Traceability batch not found.');
    }

    if (batch.cropCycleId) {
      const cropCycle = await this.prisma.cropCycle.findUnique({
        where: { id: batch.cropCycleId },
      });
      if (cropCycle) {
        await this.organizationAccess.requireMembership(
          cropCycle.organizationId,
          userId,
        );
      }
    }

    return batch;
  }

  async updateBatch(batchId: string, dto: UpdateTraceabilityBatchDto, userId: string) {
    const batch = await this.getBatch(batchId, userId);

    if (dto.status && !VALID_STATUSES.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid status. Valid statuses: ${VALID_STATUSES.join(', ')}`,
      );
    }

    return this.prisma.traceabilityBatch.update({
      where: { id: batchId },
      data: {
        cropCycleId: dto.cropCycleId ?? undefined,
        batchCode: dto.batchCode,
        productName: dto.productName,
        quantity: dto.quantity,
        unit: dto.unit,
        status: dto.status,
      },
    });
  }

  async deleteBatch(batchId: string, userId: string) {
    await this.getBatch(batchId, userId);

    return this.prisma.traceabilityBatch.delete({
      where: { id: batchId },
    });
  }

  async addEvent(batchId: string, dto: CreateTraceabilityEventDto, userId: string) {
    await this.getBatch(batchId, userId);

    return this.prisma.traceabilityEvent.create({
      data: {
        traceabilityBatchId: batchId,
        eventType: dto.eventType,
        location: dto.location ?? null,
        actorId: dto.actorId ?? null,
        notes: dto.notes ?? null,
        evidenceUrl: dto.evidenceUrl ?? null,
        metadata: dto.metadata ?? {},
      },
    });
  }

  async listEvents(batchId: string, userId: string) {
    await this.getBatch(batchId, userId);

    return this.prisma.traceabilityEvent.findMany({
      where: { traceabilityBatchId: batchId },
      orderBy: { timestamp: 'desc' },
      include: {
        traceabilityBatch: {
          select: { id: true, batchCode: true, productName: true },
        },
      },
    });
  }

  async getStats(organizationId: string, userId: string) {
    await this.organizationAccess.requireMembership(organizationId, userId);

    const batches = await this.prisma.traceabilityBatch.findMany({
      where: {
        cropCycle: {
          organizationId,
        },
      },
      include: {
        cropCycle: true,
      },
    });

    const byStatus = batches.reduce(
      (acc: Record<string, number>, batch: any) => {
        acc[batch.status] = (acc[batch.status] ?? 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    const totalEvents = await this.prisma.traceabilityEvent.count({
      where: {
        traceabilityBatch: {
          cropCycle: {
            organizationId,
          },
        },
      },
    });

    return {
      totalBatches: batches.length,
      byStatus,
      totalEvents,
      batches: batches.map((b: any) => ({
        id: b.id,
        batchCode: b.batchCode,
        productName: b.productName,
        status: b.status,
        cropCycleName: b.cropCycle?.name ?? null,
        createdAt: b.createdAt,
      })),
    };
  }
}