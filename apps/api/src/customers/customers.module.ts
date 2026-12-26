import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { CustomerAuditModule } from '../audit/customer-audit.module.js';
import { MdmModule } from '../mdm/mdm.module.js';
import { CustomerOnboardingModule } from '../onboarding/customer-onboarding.module.js';
import { CustomerHealthScoreModule } from '../customer-success/customer-health-score.module.js';
import { BillingModule } from '../billing/billing.module.js';
import { CustomerLifecycleController } from './customer-lifecycle.controller.js';
import { CustomerLifecycleService } from './customer-lifecycle.service.js';

@Module({
  imports: [
    PrismaModule,
    OrganizationsModule,
    CustomerAuditModule,
    MdmModule,
    CustomerOnboardingModule,
    CustomerHealthScoreModule,
    BillingModule,
  ],
  controllers: [CustomerLifecycleController],
  providers: [CustomerLifecycleService],
  exports: [CustomerLifecycleService],
})
export class CustomerLifecycleModule {}
