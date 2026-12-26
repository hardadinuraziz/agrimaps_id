import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { CustomerAuditModule } from '../audit/customer-audit.module.js';
import { BiKpiEngineController } from './bi-kpi-engine.controller.js';
import { BiKpiEngineService } from './bi-kpi-engine.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [BiKpiEngineController],
  providers: [BiKpiEngineService],
  exports: [BiKpiEngineService],
})
export class BiKpiEngineModule {}
