import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { CustomerAuditModule } from '../audit/customer-audit.module.js';
import { SLAPolicyController } from './sla.controller.js';
import { SLAPolicyService } from './sla.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [SLAPolicyController],
  providers: [SLAPolicyService],
  exports: [SLAPolicyService],
})
export class SLAPolicyModule {}
