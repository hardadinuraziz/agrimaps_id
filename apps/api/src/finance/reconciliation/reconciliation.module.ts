import { Module } from '@nestjs/common';
import { BankReconciliationService } from './bank-reconciliation.service.js';
import { PrismaModule } from '../../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  providers: [BankReconciliationService],
  exports: [BankReconciliationService],
})
export class ReconciliationModule {}
