import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface CreateAccountingPeriodDto {
  financeEntityId: string;
  periodName: string;
  startDate: Date | string;
  endDate: Date | string;
}

export interface CloseAccountingPeriodDto {
  periodId: string;
  closedBy: string;
}

@Injectable()
export class AccountingPeriodService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAccountingPeriodDto) {
    const start = new Date(dto.startDate);
    const end = new Date(dto.endDate);

    if (end <= start) {
      throw new BadRequestException('End date must be after start date.');
    }

    const existing = await this.prisma.accountingPeriod.findFirst({
      where: {
        financeEntityId: dto.financeEntityId,
        periodName: dto.periodName,
      },
    });

    if (existing) {
      throw new BadRequestException(
        `Accounting period ${dto.periodName} already exists.`,
      );
    }

    const overlapping = await this.prisma.accountingPeriod.findFirst({
      where: {
        financeEntityId: dto.financeEntityId,
        status: 'OPEN',
        OR: [
          {
            startDate: { lte: end },
            endDate: { gte: start },
          },
        ],
      },
    });

    if (overlapping) {
      throw new BadRequestException(
        `Period overlaps with existing open period: ${overlapping.periodName}`,
      );
    }

    return this.prisma.accountingPeriod.create({
      data: {
        financeEntityId: dto.financeEntityId,
        periodName: dto.periodName,
        startDate: start,
        endDate: end,
        status: 'OPEN',
      },
    });
  }

  async findAll(financeEntityId: string) {
    return this.prisma.accountingPeriod.findMany({
      where: { financeEntityId },
      orderBy: { startDate: 'asc' },
    });
  }

  async findOne(id: string) {
    const period = await this.prisma.accountingPeriod.findUnique({
      where: { id },
    });

    if (!period) {
      throw new NotFoundException('Accounting period not found.');
    }

    return period;
  }

  async close(dto: CloseAccountingPeriodDto) {
    const period = await this.prisma.accountingPeriod.findUnique({
      where: { id: dto.periodId },
    });

    if (!period) {
      throw new NotFoundException('Accounting period not found.');
    }

    if (period.status !== 'OPEN') {
      throw new BadRequestException(
        `Period is already ${period.status.toLowerCase()}.`,
      );
    }

    return this.prisma.accountingPeriod.update({
      where: { id: dto.periodId },
      data: {
        status: 'CLOSED',
        updatedAt: new Date(),
      },
    });
  }

  async reopen(id: string) {
    const period = await this.prisma.accountingPeriod.findUnique({
      where: { id },
    });

    if (!period) {
      throw new NotFoundException('Accounting period not found.');
    }

    if (period.status !== 'CLOSED') {
      throw new BadRequestException('Only closed periods can be reopened.');
    }

    return this.prisma.accountingPeriod.update({
      where: { id },
      data: {
        status: 'OPEN',
        updatedAt: new Date(),
      },
    });
  }

  async getOpenPeriod(financeEntityId: string) {
    return this.prisma.accountingPeriod.findFirst({
      where: {
        financeEntityId,
        status: 'OPEN',
      },
    });
  }

  async isPeriodOpen(financeEntityId: string, date: Date | string) {
    const d = new Date(date);
    const period = await this.prisma.accountingPeriod.findFirst({
      where: {
        financeEntityId,
        status: 'OPEN',
        startDate: { lte: d },
        endDate: { gte: d },
      },
    });

    return { isOpen: !!period, period };
  }
}
