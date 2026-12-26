import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PricingModule } from './pricing.module.js';
import { PlatformAuthorizationModule } from '../auth/platform-authorization.module.js';
import { PlatformPricingController } from './platform-pricing.controller.js';
import { PersistentPriceApprovalService } from './price-approval-persistence.service.js';
import { PriceAuditLogPersistenceService } from './price-audit-log-persistence.service.js';

@Module({
  imports: [PricingModule, PrismaModule, PlatformAuthorizationModule],
  controllers: [PlatformPricingController],
  providers: [PersistentPriceApprovalService, PriceAuditLogPersistenceService],
  exports: [PersistentPriceApprovalService, PriceAuditLogPersistenceService],
})
export class PricingApprovalModule {}
