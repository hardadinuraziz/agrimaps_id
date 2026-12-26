import { Module } from '@nestjs/common';
import { PredictiveAnalyticsController } from './predictive-analytics.controller.js';
import { PredictiveAnalyticsService } from './predictive-analytics.service.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { OrganizationsModule } from '../../organizations/organizations.module.js';

@Module({
  imports: [PrismaModule, OrganizationsModule],
  controllers: [PredictiveAnalyticsController],
  providers: [PredictiveAnalyticsService],
  exports: [PredictiveAnalyticsService],
})
export class PredictiveAnalyticsModule {}
