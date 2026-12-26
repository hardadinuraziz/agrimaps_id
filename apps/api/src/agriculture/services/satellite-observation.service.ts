import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';

export interface CreateSatelliteObservationDto {
  fieldId: string;
  source: string;
  observationType: string;
  captureDate: string | Date;
  cloudCover?: number;
  ndvi?: number;
  evi?: number;
  imageUrl?: string;
  metadata?: any;
  status?: string;
}

export interface UpdateSatelliteObservationDto {
  source?: string;
  observationType?: string;
  captureDate?: string | Date;
  cloudCover?: number;
  ndvi?: number;
  evi?: number;
  imageUrl?: string;
  metadata?: any;
  status?: string;
}

export interface SatelliteObservationFilters {
  organizationId: string;
  fieldId?: string;
  source?: string;
  observationType?: string;
  startDate?: string | Date;
  endDate?: string | Date;
  page?: number;
  limit?: number;
}

@Injectable()
export class SatelliteObservationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async create(dto: CreateSatelliteObservationDto, userId: string) {
    const field = await this.prisma.field.findUnique({
      where: { id: dto.fieldId },
      include: { farm: true },
    });

    if (!field) {
      throw new NotFoundException('Field not found.');
    }

    await this.organizationAccess.requireMembership(
      field.farm.organizationId,
      userId,
    );

    return this.prisma.satelliteImagery.create({
      data: {
        fieldId: dto.fieldId,
        source: dto.source,
        observationType: dto.observationType,
        captureDate: new Date(dto.captureDate),
        cloudCover: dto.cloudCover ?? null,
        ndvi: dto.ndvi ?? null,
        evi: dto.evi ?? null,
        imageUrl: dto.imageUrl ?? null,
        metadata: dto.metadata ?? {},
        status: dto.status ?? 'PENDING',
      },
    });
  }

  async list(
    filters: SatelliteObservationFilters,
    userId: string,
  ) {
    await this.organizationAccess.requireMembership(
      filters.organizationId,
      userId,
    );

    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: any = {
      field: {
        farm: {
          organizationId: filters.organizationId,
        },
      },
    };

    if (filters.fieldId) where.fieldId = filters.fieldId;
    if (filters.source) where.source = filters.source;
    if (filters.observationType) where.observationType = filters.observationType;

    if (filters.startDate || filters.endDate) {
      where.captureDate = {};
      if (filters.startDate)
        where.captureDate.gte = new Date(filters.startDate);
      if (filters.endDate)
        where.captureDate.lte = new Date(filters.endDate);
    }

    const [observations, total] = await this.prisma.$transaction(async (tx) => {
      const [observations, total] = await Promise.all([
        tx.satelliteImagery.findMany({
          where,
          orderBy: { captureDate: 'desc' },
          skip,
          take: limit,
          include: {
            field: {
              select: { id: true, name: true, fieldCode: true },
            },
          },
        }),
        tx.satelliteImagery.count({ where }),
      ]);
      return [observations, total];
    });

    return {
      observations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOne(observationId: string, userId: string) {
    const observation = await this.prisma.satelliteImagery.findUnique({
      where: { id: observationId },
      include: {
        field: {
          include: { farm: true },
        },
      },
    });

    if (!observation) {
      throw new NotFoundException('Satellite observation not found.');
    }

    await this.organizationAccess.requireMembership(
      observation.field.farm.organizationId,
      userId,
    );

    return observation;
  }

  async update(
    observationId: string,
    dto: UpdateSatelliteObservationDto,
    userId: string,
  ) {
    const observation = await this.prisma.satelliteImagery.findUnique({
      where: { id: observationId },
      include: {
        field: {
          include: { farm: true },
        },
      },
    });

    if (!observation) {
      throw new NotFoundException('Satellite observation not found.');
    }

    await this.organizationAccess.requireMembership(
      observation.field.farm.organizationId,
      userId,
    );

    return this.prisma.satelliteImagery.update({
      where: { id: observationId },
      data: {
        source: dto.source,
        observationType: dto.observationType,
        captureDate: dto.captureDate ? new Date(dto.captureDate) : undefined,
        cloudCover: dto.cloudCover ?? undefined,
        ndvi: dto.ndvi ?? undefined,
        evi: dto.evi ?? undefined,
        imageUrl: dto.imageUrl ?? undefined,
        metadata: dto.metadata ?? undefined,
        status: dto.status,
      },
    });
  }

  async deleteObservation(observationId: string, userId: string) {
    const observation = await this.prisma.satelliteImagery.findUnique({
      where: { id: observationId },
      include: {
        field: {
          include: { farm: true },
        },
      },
    });

    if (!observation) {
      throw new NotFoundException('Satellite observation not found.');
    }

    await this.organizationAccess.requireMembership(
      observation.field.farm.organizationId,
      userId,
    );

    return this.prisma.satelliteImagery.delete({
      where: { id: observationId },
    });
  }
}
