import { Module } from '@nestjs/common';
import { FinanceAuthorizationService } from './finance-authorization.service.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { OrganizationsModule } from '../../organizations/organizations.module.js';

@Module({
  imports: [PrismaModule, OrganizationsModule],
  providers: [FinanceAuthorizationService],
  exports: [FinanceAuthorizationService],
})
export class FinanceRolesModule {}
