import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { CustomerAuditModule } from '../audit/customer-audit.module.js';
import { EnterpriseIntegrationController } from './enterprise-integration.controller.js';
import { EnterpriseIntegrationService } from './enterprise-integration.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [EnterpriseIntegrationController],
  providers: [EnterpriseIntegrationService],
  exports: [EnterpriseIntegrationService],
})
export class EnterpriseIntegrationModule {}
