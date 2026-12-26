import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CurrencyService {
  constructor(private readonly prisma: PrismaService) {}

  async list(organizationId?: string) {
    return this.prisma.currency.findMany({
      where: organizationId ? { organizationId } : { isActive: true },
      orderBy: { code: 'asc' },
    });
  }

  async get(id: string, organizationId: string) {
    const record = await this.prisma.currency.findUnique({ where: { id } });
    if (!record) {
      throw new NotFoundException('Currency not found.');
    }
    return record;
  }

  async create(organizationId: string, input: Record<string, any>, createdBy: string) {
    try {
      return await this.prisma.currency.create({
        data: { ...input, organizationId, createdBy },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('A currency with this code already exists.');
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
    const existing = await this.prisma.currency.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Currency not found.');
    }
    return this.prisma.currency.update({ where: { id }, data: { ...input, updatedBy } });
  }

  async remove(id: string, organizationId: string) {
    const existing = await this.prisma.currency.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Currency not found.');
    }
    return this.prisma.currency.delete({ where: { id } });
  }
}
