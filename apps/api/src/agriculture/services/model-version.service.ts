import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface CreateModelVersionDto {
  name: string;
  version: string;
  type: string;
  description?: string;
  isActive?: boolean;
  metrics?: any;
  trainedAt?: string | Date;
}

export interface UpdateModelVersionDto {
  name?: string;
  version?: string;
  type?: string;
  description?: string;
  isActive?: boolean;
  metrics?: any;
  trainedAt?: string | Date;
}

@Injectable()
export class ModelVersionService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateModelVersionDto) {
    return this.prisma.modelVersion.create({
      data: {
        name: dto.name,
        version: dto.version,
        type: dto.type,
        description: dto.description ?? null,
        isActive: dto.isActive ?? true,
        metrics: dto.metrics ?? {},
        trainedAt: dto.trainedAt ? new Date(dto.trainedAt) : null,
      },
    });
  }

  async list(filters?: { name?: string; type?: string; isActive?: boolean }) {
    const where: any = {};
    if (filters?.name) where.name = filters.name;
    if (filters?.type) where.type = filters.type;
    if (filters?.isActive !== undefined) where.isActive = filters.isActive;

    return this.prisma.modelVersion.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async getOne(id: string) {
    const modelVersion = await this.prisma.modelVersion.findUnique({
      where: { id },
      include: { predictions: { select: { id: true, type: true, status: true } } },
    });

    if (!modelVersion) {
      throw new NotFoundException('Model version not found.');
    }

    return modelVersion;
  }

  async update(id: string, dto: UpdateModelVersionDto) {
    await this.getOne(id);

    return this.prisma.modelVersion.update({
      where: { id },
      data: {
        name: dto.name,
        version: dto.version,
        type: dto.type,
        description: dto.description,
        isActive: dto.isActive,
        metrics: dto.metrics,
        trainedAt: dto.trainedAt ? new Date(dto.trainedAt) : undefined,
      },
    });
  }

  async delete(id: string) {
    await this.getOne(id);

    return this.prisma.modelVersion.delete({
      where: { id },
    });
  }

  async activate(id: string) {
    await this.getOne(id);

    return this.prisma.modelVersion.update({
      where: { id },
      data: { isActive: true },
    });
  }

  async deactivate(id: string) {
    await this.getOne(id);

    return this.prisma.modelVersion.update({
      where: { id },
      data: { isActive: false },
    });
  }
}