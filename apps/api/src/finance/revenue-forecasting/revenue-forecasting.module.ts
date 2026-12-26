import { Module } from '@nestjs/common';
import { RevenueForecastingController } from './revenue-forecasting.controller.js';
import { RevenueForecastingService } from './revenue-forecasting.service.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { OrganizationsModule } from '../../organizations/organizations.module.js';
import { MultiCurrencyModule } from '../multi-currency/multi-currency.module.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, MultiCurrencyModule],
  controllers: [RevenueForecastingController],
  providers: [RevenueForecastingService],
  exports: [RevenueForecastingService],
})
export class RevenueForecastingModule {}
