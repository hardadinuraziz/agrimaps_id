import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { OrganizationsModule } from '../../organizations/organizations.module.js';
import { CustomerAuditModule } from '../../audit/customer-audit.module.js';
import { CustomerFollowUpController } from './customer-follow-up.controller.js';
import { CustomerFollowUpService } from './customer-follow-up.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [CustomerFollowUpController],
  providers: [CustomerFollowUpService],
  exports: [CustomerFollowUpService],
})
export class CustomerFollowUpModule {}
