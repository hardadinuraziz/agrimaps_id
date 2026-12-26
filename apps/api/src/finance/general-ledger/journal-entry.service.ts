import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface CreateJournalLineDto {
  chartOfAccountId: string;
  debit: number;
  credit: number;
  currency?: string;
  exchangeRate?: number;
  description?: string;
  reference?: string;
}

export interface CreateJournalEntryDto {
  financeEntityId: string;
  legalEntityId: string;
  journalNumber: string;
  accountingDate: Date | string;
  currency?: string;
  lines: CreateJournalLineDto[];
  sourceDocumentId?: string;
  sourceDocumentType?: string;
  createdBy?: string;
}

export interface PostJournalEntryDto {
  journalEntryId: string;
  approvedBy?: string;
}

export interface ReverseJournalEntryDto {
  originalJournalEntryId: string;
  reversalJournalNumber: string;
  accountingDate: Date | string;
  reason?: string;
  createdBy?: string;
}

@Injectable()
export class JournalEntryService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateJournalEntryDto) {
    this.validateDoubleEntry(dto.lines);

    const existing = await this.prisma.journalEntry.findUnique({
      where: { journalNumber: dto.journalNumber },
    });

    if (existing) {
      throw new BadRequestException(
        `Journal number ${dto.journalNumber} already exists.`,
      );
    }

    const totalDebit = dto.lines.reduce(
      (sum, line) => sum + Number(line.debit || 0),
      0,
    );
    const totalCredit = dto.lines.reduce(
      (sum, line) => sum + Number(line.credit || 0),
      0,
    );

    return this.prisma.$transaction(async (tx) => {
      const journalEntry = await tx.journalEntry.create({
        data: {
          financeEntityId: dto.financeEntityId,
          legalEntityId: dto.legalEntityId,
          journalNumber: dto.journalNumber,
          accountingDate: new Date(dto.accountingDate),
          status: 'DRAFT',
          totalDebit,
          totalCredit,
          currency: dto.currency ?? 'IDR',
          sourceDocumentId: dto.sourceDocumentId,
          sourceDocumentType: dto.sourceDocumentType,
          createdBy: dto.createdBy,
          lines: {
            create: dto.lines.map((line) => ({
              chartOfAccountId: line.chartOfAccountId,
              debit: line.debit,
              credit: line.credit,
              currency: line.currency ?? dto.currency ?? 'IDR',
              exchangeRate: line.exchangeRate,
              description: line.description,
              reference: line.reference,
            })),
          },
        },
        include: {
          lines: {
            include: {
              chartOfAccount: true,
            },
          },
        },
      });

      return journalEntry;
    });
  }

  async findAll(financeEntityId: string, status?: string) {
    return this.prisma.journalEntry.findMany({
      where: {
        financeEntityId,
        ...(status ? { status } : {}),
      },
      include: {
        lines: {
          include: {
            chartOfAccount: true,
          },
        },
      },
      orderBy: { accountingDate: 'desc' },
    });
  }

  async findOne(id: string) {
    const entry = await this.prisma.journalEntry.findUnique({
      where: { id },
      include: {
        lines: {
          include: {
            chartOfAccount: true,
          },
        },
      },
    });

    if (!entry) {
      throw new NotFoundException('Journal entry not found.');
    }

    return entry;
  }

  async post(dto: PostJournalEntryDto) {
    const entry = await this.prisma.journalEntry.findUnique({
      where: { id: dto.journalEntryId },
      include: { lines: true },
    });

    if (!entry) {
      throw new NotFoundException('Journal entry not found.');
    }

    if (entry.status !== 'DRAFT') {
      throw new BadRequestException(
        `Journal entry is already ${entry.status.toLowerCase()}.`,
      );
    }

    this.validateDoubleEntry(
      (entry.lines as { chartOfAccountId: string; debit: number; credit: number }[]).map((line) => ({
        chartOfAccountId: line.chartOfAccountId,
        debit: Number(line.debit),
        credit: Number(line.credit),
      })),
    );

    return this.prisma.journalEntry.update({
      where: { id: dto.journalEntryId },
      data: {
        status: 'POSTED',
        approvedBy: dto.approvedBy,
        approvedAt: new Date(),
      },
      include: {
        lines: {
          include: {
            chartOfAccount: true,
          },
        },
      },
    });
  }

  async reverse(dto: ReverseJournalEntryDto) {
    const original = await this.prisma.journalEntry.findUnique({
      where: { id: dto.originalJournalEntryId },
      include: { lines: true },
    });

    if (!original) {
      throw new NotFoundException('Original journal entry not found.');
    }

    if (original.status !== 'POSTED') {
      throw new BadRequestException('Only posted journal entries can be reversed.');
    }

    const reversalNumberExists = await this.prisma.journalEntry.findUnique({
      where: { journalNumber: dto.reversalJournalNumber },
    });

    if (reversalNumberExists) {
      throw new BadRequestException(
        `Reversal journal number ${dto.reversalJournalNumber} already exists.`,
      );
    }

    const lines = (original.lines as { chartOfAccountId: string; debit: number; credit: number; currency: string; exchangeRate: number | null }[]).map((line) => ({
      chartOfAccountId: line.chartOfAccountId,
      debit: Number(line.credit),
      credit: Number(line.debit),
      currency: line.currency,
      exchangeRate: line.exchangeRate,
      description: `Reversal of ${original.journalNumber}: ${dto.reason ?? ''}`,
      reference: original.journalNumber,
    }));

    const totalDebit = lines.reduce((sum: number, l: { debit: number; credit: number }) => sum + l.debit, 0);
    const totalCredit = lines.reduce((sum: number, l: { debit: number; credit: number }) => sum + l.credit, 0);

    return this.prisma.$transaction(async (tx) => {
      const reversal = await tx.journalEntry.create({
        data: {
          financeEntityId: original.financeEntityId,
          legalEntityId: original.legalEntityId,
          journalNumber: dto.reversalJournalNumber,
          accountingDate: new Date(dto.accountingDate),
          status: 'POSTED',
          totalDebit,
          totalCredit,
          currency: original.currency,
          sourceDocumentId: original.sourceDocumentId,
          sourceDocumentType: original.sourceDocumentType,
          reversalOfId: original.id,
          createdBy: dto.createdBy,
          lines: {
            create: lines,
          },
        },
        include: {
          lines: {
            include: {
              chartOfAccount: true,
            },
          },
        },
      });

      await tx.journalEntry.update({
        where: { id: original.id },
        data: {},
      });

      return reversal;
    });
  }

  async getTrialBalance(financeEntityId: string, asOfDate: Date) {
    const entries = await this.prisma.journalEntry.findMany({
      where: {
        financeEntityId,
        status: 'POSTED',
        accountingDate: {
          lte: asOfDate,
        },
      },
      include: {
        lines: {
          include: {
            chartOfAccount: true,
          },
        },
      },
    });

    const accountBalances = new Map<
      string,
      { accountCode: string; accountName: string; accountType: string; debit: number; credit: number }
    >();

    for (const entry of entries) {
      for (const line of entry.lines) {
        const key = line.chartOfAccountId;
        const existing = accountBalances.get(key) || {
          accountCode: line.chartOfAccount.code,
          accountName: line.chartOfAccount.name,
          accountType: line.chartOfAccount.accountType,
          debit: 0,
          credit: 0,
        };
        existing.debit += Number(line.debit);
        existing.credit += Number(line.credit);
        accountBalances.set(key, existing);
      }
    }

    const accounts = Array.from(accountBalances.values());
    const totalDebit = accounts.reduce((sum, a) => sum + a.debit, 0);
    const totalCredit = accounts.reduce((sum, a) => sum + a.credit, 0);

    return {
      asOfDate,
      accounts,
      totalDebit,
      totalCredit,
      balanced: Math.abs(totalDebit - totalCredit) < 0.001,
    };
  }

  private validateDoubleEntry(lines: CreateJournalLineDto[] | { chartOfAccountId: string; debit: number; credit: number }[]) {
    if (!lines || lines.length === 0) {
      throw new BadRequestException('Journal entry must have at least one line.');
    }

    const totalDebit = lines.reduce((sum, line) => sum + Number(line.debit || 0), 0);
    const totalCredit = lines.reduce((sum, line) => sum + Number(line.credit || 0), 0);

    if (Math.abs(totalDebit - totalCredit) > 0.001) {
      throw new BadRequestException(
        `Journal entry is not balanced: total debit ${totalDebit} != total credit ${totalCredit}`,
      );
    }

    for (const line of lines) {
      if (line.debit > 0 && line.credit > 0) {
        throw new BadRequestException(
          'A journal line cannot have both debit and credit amounts.',
        );
      }
      if (line.debit === 0 && line.credit === 0) {
        throw new BadRequestException(
          'A journal line must have either a debit or credit amount.',
        );
      }
    }
  }
}
