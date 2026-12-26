import { Module } from '@nestjs/common';
import { ChartOfAccountsService } from './chart-of-accounts.service.js';
import { JournalEntryService } from './journal-entry.service.js';
import { AccountingPeriodService } from './accounting-period.service.js';
import { PrismaModule } from '../../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  providers: [
    ChartOfAccountsService,
    JournalEntryService,
    AccountingPeriodService,
  ],
  exports: [
    ChartOfAccountsService,
    JournalEntryService,
    AccountingPeriodService,
  ],
})
export class GeneralLedgerModule {}
