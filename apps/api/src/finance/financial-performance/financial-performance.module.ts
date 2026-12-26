import { Module } from '@nestjs/common';
import { FinancialPerformanceController } from './financial-performance.controller.js';
import { FinancialPerformanceService } from './financial-performance.service.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { OrganizationsModule } from '../../organizations/organizations.module.js';
import { MultiCurrencyModule } from '../multi-currency/multi-currency.module.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, MultiCurrencyModule],
  controllers: [FinancialPerformanceController],
  providers: [FinancialPerformanceService],
  exports: [FinancialPerformanceService],
})
export class FinancialPerformanceModule {}
