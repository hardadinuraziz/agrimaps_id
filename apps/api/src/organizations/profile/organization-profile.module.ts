import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations.module.js';
import { CustomerAuditModule } from '../../audit/customer-audit.module.js';
import { OrganizationProfileController } from './organization-profile.controller.js';
import { OrganizationProfileService } from './organization-profile.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [OrganizationProfileController],
  providers: [OrganizationProfileService],
  exports: [OrganizationProfileService],
})
export class OrganizationProfileModule {}
