import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { EntitlementService } from './entitlement.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule],
  providers: [EntitlementService],
  exports: [EntitlementService],
})
export class EntitlementModule {}
