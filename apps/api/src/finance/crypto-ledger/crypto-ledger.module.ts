import { Module } from '@nestjs/common';
import { CryptoLedgerService } from './crypto-ledger.service.js';
import { PrismaModule } from '../../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  providers: [CryptoLedgerService],
  exports: [CryptoLedgerService],
})
export class CryptoLedgerModule {}
