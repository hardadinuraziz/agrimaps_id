import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsController } from './organizations.controller.js';
import { OrganizationAccessService } from './organization-access.service.js';
import { OrganizationsService } from './organizations.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [OrganizationsController],
  providers: [OrganizationAccessService, OrganizationsService],
  exports: [OrganizationAccessService, OrganizationsService],
})
export class OrganizationsModule {}
