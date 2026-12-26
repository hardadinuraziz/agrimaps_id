import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PricingModule } from '../pricing/pricing.module.js';
import { BillingService } from '../billing/billing.service.js';
import { SubscriptionService } from '../billing/subscription.service.js';

@Module({
  imports: [OrganizationsModule, PrismaModule, PricingModule],
  providers: [BillingService, SubscriptionService],
  exports: [BillingService, SubscriptionService],
})
export class BillingCoreModule {}
