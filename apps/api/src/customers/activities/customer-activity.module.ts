import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { OrganizationsModule } from '../../organizations/organizations.module.js';
import { CustomerAuditModule } from '../../audit/customer-audit.module.js';
import { CustomerActivityController } from './customer-activity.controller.js';
import { CustomerActivityService } from './customer-activity.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [CustomerActivityController],
  providers: [CustomerActivityService],
  exports: [CustomerActivityService],
})
export class CustomerActivityModule {}
