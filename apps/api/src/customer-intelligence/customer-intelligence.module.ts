import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { CustomerAuditModule } from '../audit/customer-audit.module.js';
import { CustomerIntelligenceController } from './customer-intelligence.controller.js';
import { CustomerIntelligenceService } from './customer-intelligence.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [CustomerIntelligenceController],
  providers: [CustomerIntelligenceService],
  exports: [CustomerIntelligenceService],
})
export class CustomerIntelligenceModule {}
