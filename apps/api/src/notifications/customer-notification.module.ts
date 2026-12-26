import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { CustomerAuditModule } from '../audit/customer-audit.module.js';
import { CustomerNotificationController } from './customer-notification.controller.js';
import { CustomerNotificationService } from './customer-notification.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [CustomerNotificationController],
  providers: [CustomerNotificationService],
  exports: [CustomerNotificationService],
})
export class CustomerNotificationModule {}
