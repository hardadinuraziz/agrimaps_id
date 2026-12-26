import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PricingService } from './pricing.service.js';
import { PricingAdminController } from './pricing-admin.controller.js';
import { PricingController } from './pricing.controller.js';
import { PriceApprovalService } from './price-approval.service.js';
import { PriceAuditLogService } from '../billing/price-audit-log.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [PricingAdminController, PricingController],
  providers: [PricingService, PriceApprovalService, PriceAuditLogService],
  exports: [PricingService, PriceApprovalService, PriceAuditLogService],
})
export class PricingModule {}