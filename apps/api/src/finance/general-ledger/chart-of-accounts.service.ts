import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface CreateChartOfAccountDto {
  financeEntityId: string;
  code: string;
  name: string;
  accountType: string;
  currency?: string;
  parentId?: string;
  description?: string;
}

export interface UpdateChartOfAccountDto {
  code?: string;
  name?: string;
  accountType?: string;
  currency?: string;
  parentId?: string;
  description?: string;
  isActive?: boolean;
}

@Injectable()
export class ChartOfAccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateChartOfAccountDto) {
    const existing = await this.prisma.chartOfAccount.findFirst({
      where: {
        financeEntityId: dto.financeEntityId,
        code: dto.code,
      },
    });

    if (existing) {
      throw new BadRequestException(
        `Account code ${dto.code} already exists for this finance entity.`,
      );
    }

    if (dto.parentId) {
      const parent = await this.prisma.chartOfAccount.findUnique({
        where: { id: dto.parentId },
      });
      if (!parent) {
        throw new NotFoundException('Parent account not found.');
      }
      if (parent.financeEntityId !== dto.financeEntityId) {
        throw new BadRequestException(
          'Parent account belongs to a different finance entity.',
        );
      }
    }

    return this.prisma.chartOfAccount.create({
      data: {
        financeEntityId: dto.financeEntityId,
        code: dto.code,
        name: dto.name,
        accountType: dto.accountType as any,
        currency: dto.currency ?? 'IDR',
        parentId: dto.parentId,
        description: dto.description,
      },
    });
  }

  async findAll(financeEntityId: string) {
    return this.prisma.chartOfAccount.findMany({
      where: { financeEntityId, isActive: true },
      include: {
        parent: true,
        children: true,
      },
      orderBy: { code: 'asc' },
    });
  }

  async findOne(id: string) {
    const account = await this.prisma.chartOfAccount.findUnique({
      where: { id },
      include: {
        parent: true,
        children: true,
      },
    });

    if (!account) {
      throw new NotFoundException('Chart of account not found.');
    }

    return account;
  }

  async update(id: string, dto: UpdateChartOfAccountDto) {
    const account = await this.prisma.chartOfAccount.findUnique({
      where: { id },
    });

    if (!account) {
      throw new NotFoundException('Chart of account not found.');
    }

    return this.prisma.chartOfAccount.update({
      where: { id },
      data: {
        code: dto.code,
        name: dto.name,
        accountType: dto.accountType as any,
        currency: dto.currency,
        parentId: dto.parentId,
        description: dto.description,
        isActive: dto.isActive,
      },
    });
  }

  async remove(id: string) {
    const account = await this.prisma.chartOfAccount.findUnique({
      where: { id },
    });

    if (!account) {
      throw new NotFoundException('Chart of account not found.');
    }

    const children = await this.prisma.chartOfAccount.findFirst({
      where: { parentId: id },
    });

    if (children) {
      throw new BadRequestException(
        'Cannot delete account with child accounts.',
      );
    }

    return this.prisma.chartOfAccount.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
