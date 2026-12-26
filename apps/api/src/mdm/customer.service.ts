import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CustomerService {
  constructor(private readonly prisma: PrismaService) {}

  async list(organizationId: string) {
    return this.prisma.customer.findMany({
      where: { organizationId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async get(id: string, organizationId: string) {
    const record = await this.prisma.customer.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundException('Customer not found.');
    }
    if (record.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return record;
  }

  async create(organizationId: string, input: Record<string, any>, createdBy: string) {
    try {
      return await this.prisma.customer.create({
        data: { ...input, organizationId, createdBy },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('A customer with this unique value already exists.');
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
    const existing = await this.prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Customer not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return this.prisma.customer.update({ where: { id }, data: { ...input, updatedBy } });
  }

  async remove(id: string, organizationId: string) {
    const existing = await this.prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Customer not found.');
    }
    if (existing.organizationId !== organizationId) {
      throw new ConflictException('Tenant isolation violation.');
    }
    return this.prisma.customer.delete({ where: { id } });
  }
}
