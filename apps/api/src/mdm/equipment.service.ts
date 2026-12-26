import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class EquipmentService {
  constructor(private readonly prisma: PrismaService) {}

  async list(organizationId: string) {
    return this.prisma.equipment.findMany({
      where: { organizationId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async get(id: string, organizationId: string) {
    const record = await this.prisma.equipment.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundException('Equipment not found.');
    }
    if (record.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return record;
  }

  async create(organizationId: string, input: Record<string, any>, createdBy: string) {
    try {
      return await this.prisma.equipment.create({
        data: { ...input, organizationId, createdBy },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Equipment with this code already exists.');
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
    const existing = await this.prisma.equipment.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Equipment not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return this.prisma.equipment.update({ where: { id }, data: { ...input, updatedBy } });
  }

  async remove(id: string, organizationId: string) {
    const existing = await this.prisma.equipment.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Equipment not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return this.prisma.equipment.delete({ where: { id } });
  }
}
