import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class UnitOfMeasureService {
  constructor(private readonly prisma: PrismaService) {}

  async list(organizationId?: string) {
    return this.prisma.unitOfMeasure.findMany({
      where: organizationId ? { organizationId } : { isSystem: true },
      orderBy: { name: 'asc' },
    });
  }

  async get(id: string, organizationId: string) {
    const record = await this.prisma.unitOfMeasure.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundException('Unit of measure not found.');
    }
    if (record.organizationId !== organizationId && !record.isSystem) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return record;
  }

  async create(organizationId: string, input: Record<string, any>, createdBy: string) {
    try {
      return await this.prisma.unitOfMeasure.create({
        data: { ...input, organizationId, createdBy },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('A unit of measure with this code already exists.');
      }
      throw error;
    }
  }

  async update(
    id: string,
    organizationId: string,
    input: Record<string, any>,
    updatedBy: string,
  ) {
    const existing = await this.prisma.unitOfMeasure.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Unit of measure not found.');
    }
    if (existing.organizationId !== organizationId && !existing.isSystem) {
      throw new ConflictException('Tenant isolation violation.');
    }
    if (existing.isSystem) {
      throw new ConflictException('System units of measure cannot be modified.');
    }
    return this.prisma.unitOfMeasure.update({ where: { id }, data: { ...input, updatedBy } });
  }

  async remove(id: string, organizationId: string) {
    const existing = await this.prisma.unitOfMeasure.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Unit of measure not found.');
    }
    if (existing.organizationId !== organizationId && !existing.isSystem) {
      throw new ConflictException('Tenant isolation violation.');
    }
    if (existing.isSystem) {
      throw new ConflictException('System units of measure cannot be deleted.');
    }
    return this.prisma.unitOfMeasure.delete({ where: { id } });
  }
}
