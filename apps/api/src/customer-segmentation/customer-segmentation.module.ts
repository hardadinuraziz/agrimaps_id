import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { CustomerAuditModule } from '../audit/customer-audit.module.js';
import { CustomerSegmentationController } from './customer-segmentation.controller.js';
import { CustomerSegmentationService } from './customer-segmentation.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [CustomerSegmentationController],
  providers: [CustomerSegmentationService],
  exports: [CustomerSegmentationService],
})
export class CustomerSegmentationModule {}
