import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { CustomerAuditModule } from '../audit/customer-audit.module.js';
import { CustomerSuccessOpsController } from './customer-success-ops.controller.js';
import { CustomerSuccessOpsService } from './customer-success-ops.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [CustomerSuccessOpsController],
  providers: [CustomerSuccessOpsService],
  exports: [CustomerSuccessOpsService],
})
export class CustomerSuccessOpsModule {}
