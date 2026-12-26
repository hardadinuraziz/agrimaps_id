import { Module } from '@nestjs/common';
import { ExchangeRateService } from './exchange-rate.service.js';
import { PrismaModule } from '../../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  providers: [ExchangeRateService],
  exports: [ExchangeRateService],
})
export class MultiCurrencyModule {}
