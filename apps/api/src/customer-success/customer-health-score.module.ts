import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { CustomerAuditModule } from '../audit/customer-audit.module.js';
import { CustomerHealthScoreController } from './customer-health-score.controller.js';
import { CustomerHealthScoreService } from './customer-health-score.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [CustomerHealthScoreController],
  providers: [CustomerHealthScoreService],
  exports: [CustomerHealthScoreService],
})
export class CustomerHealthScoreModule {}
