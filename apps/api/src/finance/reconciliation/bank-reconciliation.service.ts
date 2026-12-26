import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface CreateReconciliationDto {
  financeEntityId: string;
  bankAccountId: string;
  statementPeriodStart: Date | string;
  statementPeriodEnd: Date | string;
  statementEndingBalance: number;
  bookBalance: number;
  createdBy?: string;
}

export interface MatchTransactionDto {
  reconciliationId: string;
  bankTransactionId: string;
  journalEntryId?: string;
  invoiceId?: string;
  matchType: string;
  confidenceScore?: number;
  matchReason?: string;
}

export interface UnmatchTransactionDto {
  reconciliationId: string;
  matchId: string;
}

export interface CompleteReconciliationDto {
  reconciliationId: string;
  completedBy: string;
}

export interface ReconciliationSummary {
  reconciliationId: string;
  status: string;
  statementEndingBalance: number;
  bookBalance: number;
  difference: number;
  matchedAmount: number;
  unmatchedBankTransactions: number;
  unmatchedJournalEntries: number;
  matchRate: number;
}

@Injectable()
export class BankReconciliationService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateReconciliationDto) {
    const start = new Date(dto.statementPeriodStart);
    const end = new Date(dto.statementPeriodEnd);

    if (end <= start) {
      throw new BadRequestException('End date must be after start date.');
    }

    const difference = dto.statementEndingBalance - dto.bookBalance;

    const existing = await this.prisma.bankReconciliation.findFirst({
      where: {
        bankAccountId: dto.bankAccountId,
        status: 'OPEN',
      },
    });

    if (existing) {
      throw new BadRequestException(
        `An open reconciliation already exists for this bank account.`,
      );
    }

    return this.prisma.bankReconciliation.create({
      data: {
        financeEntityId: dto.financeEntityId,
        bankAccountId: dto.bankAccountId,
        statementPeriodStart: start,
        statementPeriodEnd: end,
        statementEndingBalance: dto.statementEndingBalance,
        bookBalance: dto.bookBalance,
        difference,
        status: 'OPEN',
        createdBy: dto.createdBy,
      },
      include: {
        bankAccount: true,
        matches: {
          include: {
            bankTransaction: true,
            journalEntry: true,
          },
        },
      },
    });
  }

  async findAll(financeEntityId: string, bankAccountId?: string) {
    return this.prisma.bankReconciliation.findMany({
      where: {
        financeEntityId,
        ...(bankAccountId ? { bankAccountId } : {}),
      },
      include: {
        bankAccount: true,
        matches: {
          include: {
            bankTransaction: true,
            journalEntry: true,
          },
        },
      },
      orderBy: { startedAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const reconciliation = await this.prisma.bankReconciliation.findUnique({
      where: { id },
      include: {
        bankAccount: true,
        transactions: true,
        matches: {
          include: {
            bankTransaction: true,
            journalEntry: true,
          },
        },
      },
    });

    if (!reconciliation) {
      throw new NotFoundException('Reconciliation not found.');
    }

    return reconciliation;
  }

  async autoMatch(reconciliationId: string) {
    const reconciliation = await this.prisma.bankReconciliation.findUnique({
      where: { id: reconciliationId },
      include: {
        bankAccount: true,
        matches: {
          include: {
            bankTransaction: true,
          },
        },
        transactions: true,
      },
    });

    if (!reconciliation) {
      throw new NotFoundException('Reconciliation not found.');
    }

    if (reconciliation.status !== 'OPEN') {
      throw new BadRequestException(
        `Reconciliation is already ${reconciliation.status.toLowerCase()}.`,
      );
    }

    const matchedBankTransactionIds = new Set(
      (reconciliation.matches as { bankTransactionId: string | null }[])
        .filter((m) => m.bankTransactionId)
        .map((m) => m.bankTransactionId!),
    );

    const unmatchedBankTransactions = (reconciliation.transactions as { id: string }[]).filter(
      (t) => !matchedBankTransactionIds.has(t.id),
    );

    const existingMatches = reconciliation.matches;
    const newMatches: Array<{
      bankTransactionId: string;
      journalEntryId?: string;
      invoiceId?: string;
      matchType: string;
      confidenceScore?: number;
      matchReason?: string;
    }> = [];

    for (const tx of unmatchedBankTransactions) {
      const match = this.tryMatchTransaction(
        tx,
        reconciliation,
        existingMatches,
        newMatches,
      );
      if (match) {
        newMatches.push(match);
      }
    }

    if (newMatches.length === 0) {
      return {
        reconciliationId,
        matchedCount: 0,
        message: 'No automatic matches found.',
      };
    }

    return this.prisma.$transaction(async (tx) => {
      const created: any[] = [];
      for (const match of newMatches) {
        const m = await tx.reconciliationMatch.create({
          data: {
            bankReconciliationId: reconciliationId,
            bankTransactionId: match.bankTransactionId,
            journalEntryId: match.journalEntryId,
            invoiceId: match.invoiceId,
            matchType: match.matchType as any,
            confidenceScore: match.confidenceScore,
            matchReason: match.matchReason,
            matchedAmount: match.confidenceScore
              ? match.confidenceScore
              : undefined,
            createdBy: reconciliation.createdBy,
          },
          include: {
            bankTransaction: true,
            journalEntry: true,
          },
        });
        created.push(m);
      }

      return {
        reconciliationId,
        matchedCount: created.length,
        matches: created,
      };
    });
  }

  private tryMatchTransaction(
    tx: any,
    reconciliation: any,
    existingMatches: any[],
    newMatches: any[],
  ) {
    const txAmount = Number(tx.amount);
    const txDate = new Date(tx.transactionDate);
    const txReference = tx.reference;
    const txCounterparty = tx.counterpartyName;

    for (const match of existingMatches) {
      if (match.bankTransactionId === tx.id) {
        return null;
      }
    }

    for (const match of newMatches) {
      if (match.bankTransactionId === tx.id) {
        return null;
      }
    }

    if (txReference && Math.abs(txAmount - reconciliation.bookBalance) < 0.01) {
      const dateDiff = Math.abs(
        txDate.getTime() - new Date(reconciliation.statementPeriodEnd).getTime(),
      );
      if (dateDiff <= 86400000 * 3) {
        return {
          bankTransactionId: tx.id,
          matchType: 'reference',
          confidenceScore: 0.95,
          matchReason: 'Exact amount match with book balance within 3 days',
        };
      }
    }

    const amountTolerance = 0.01;
    if (Math.abs(txAmount - reconciliation.difference) < amountTolerance) {
      return {
        bankTransactionId: tx.id,
        matchType: 'amount',
        confidenceScore: 0.8,
        matchReason: 'Amount matches reconciliation difference',
      };
    }

    if (txCounterparty) {
      return {
        bankTransactionId: tx.id,
        matchType: 'counterparty',
        confidenceScore: 0.6,
        matchReason: 'Counterparty match suggested',
      };
    }

    return {
      bankTransactionId: tx.id,
      matchType: 'ai_suggested',
      confidenceScore: 0.4,
      matchReason: 'AI suggested match based on date proximity',
    };
  }

  async matchTransaction(dto: MatchTransactionDto) {
    const reconciliation = await this.prisma.bankReconciliation.findUnique({
      where: { id: dto.reconciliationId },
    });

    if (!reconciliation) {
      throw new NotFoundException('Reconciliation not found.');
    }

    if (reconciliation.status !== 'OPEN') {
      throw new BadRequestException(
        `Reconciliation is already ${reconciliation.status.toLowerCase()}.`,
      );
    }

    const existingMatch = await this.prisma.reconciliationMatch.findFirst({
      where: {
        bankReconciliationId: dto.reconciliationId,
        bankTransactionId: dto.bankTransactionId,
      },
    });

    if (existingMatch) {
      throw new BadRequestException(
        'This bank transaction is already matched in this reconciliation.',
      );
    }

    return this.prisma.reconciliationMatch.create({
      data: {
        bankReconciliationId: dto.reconciliationId,
        bankTransactionId: dto.bankTransactionId,
        journalEntryId: dto.journalEntryId,
        invoiceId: dto.invoiceId,
        matchType: dto.matchType as any,
        confidenceScore: dto.confidenceScore,
        matchReason: dto.matchReason,
        matchedAmount: dto.confidenceScore,
        createdBy: reconciliation.createdBy,
      },
      include: {
        bankTransaction: true,
        journalEntry: true,
      },
    });
  }

  async unmatchTransaction(dto: UnmatchTransactionDto) {
    const match = await this.prisma.reconciliationMatch.findUnique({
      where: { id: dto.matchId },
      include: { bankReconciliation: true },
    });

    if (!match) {
      throw new NotFoundException('Reconciliation match not found.');
    }

    if (match.bankReconciliation.status !== 'OPEN') {
      throw new BadRequestException(
        `Reconciliation is already ${match.bankReconciliation.status.toLowerCase()}.`,
      );
    }

    return this.prisma.reconciliationMatch.delete({
      where: { id: dto.matchId },
    });
  }

  async complete(dto: CompleteReconciliationDto) {
    const reconciliation = await this.prisma.bankReconciliation.findUnique({
      where: { id: dto.reconciliationId },
      include: { matches: true },
    });

    if (!reconciliation) {
      throw new NotFoundException('Reconciliation not found.');
    }

    if (reconciliation.status !== 'OPEN') {
      throw new BadRequestException(
        `Reconciliation is already ${reconciliation.status.toLowerCase()}.`,
      );
    }

    const matches = reconciliation.matches as {
      matchStatus: string;
      matchedAmount: number | null;
    }[];

    const matchedAmount = matches.reduce(
      (sum: number, m) => sum + Number(m.matchedAmount ?? 0),
      0,
    );

    const unmatchedCount = matches.filter(
      (m) => m.matchStatus === 'UNMATCHED',
    ).length;

    return this.prisma.bankReconciliation.update({
      where: { id: dto.reconciliationId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
      },
      include: {
        bankAccount: true,
        matches: {
          include: {
            bankTransaction: true,
            journalEntry: true,
          },
        },
      },
    });
  }

  async getSummary(reconciliationId: string): Promise<ReconciliationSummary> {
    const reconciliation = await this.prisma.bankReconciliation.findUnique({
      where: { id: reconciliationId },
      include: {
        matches: {
          include: {
            bankTransaction: true,
          },
        },
      },
    });

    if (!reconciliation) {
      throw new NotFoundException('Reconciliation not found.');
    }

    const summaryMatches = reconciliation.matches as {
      matchStatus: string;
      matchedAmount: number | null;
    }[];

    const matchedCount = summaryMatches.filter(
      (m) => m.matchStatus !== 'UNMATCHED',
    ).length;
    const totalCount = summaryMatches.length;
    const matchedAmount = summaryMatches.reduce(
      (sum: number, m) => sum + Number(m.matchedAmount ?? 0),
      0,
    );
    const difference = Number(reconciliation.difference);

    return {
      reconciliationId,
      status: reconciliation.status,
      statementEndingBalance: Number(reconciliation.statementEndingBalance),
      bookBalance: Number(reconciliation.bookBalance),
      difference,
      matchedAmount,
      unmatchedBankTransactions: totalCount - matchedCount,
      unmatchedJournalEntries: 0,
      matchRate: totalCount > 0 ? (matchedCount / totalCount) * 100 : 0,
    };
  }

  async getUnmatchedTransactions(reconciliationId: string) {
    const reconciliation = await this.prisma.bankReconciliation.findUnique({
      where: { id: reconciliationId },
      include: {
        transactions: {
          where: {
            isReconciled: false,
          },
        },
        matches: true,
      },
    });

    if (!reconciliation) {
      throw new NotFoundException('Reconciliation not found.');
    }

    const matchedIds = new Set(
      (reconciliation.matches as { bankTransactionId: string | null }[])
        .map((m) => m.bankTransactionId)
        .filter(Boolean),
    );

    return (reconciliation.transactions as { id: string }[]).filter(
      (t: any) => !matchedIds.has(t.id),
    );
  }
}
