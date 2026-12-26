import { Module } from '@nestjs/common';
import { GisController } from './gis.controller.js';
import { GisService } from './gis.service.js';
import { AdvancedGisService } from './advanced-gis.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';

@Module({
  imports: [PrismaModule, OrganizationsModule],
  controllers: [GisController],
  providers: [GisService, AdvancedGisService],
  exports: [GisService, AdvancedGisService],
})
export class GisModule {}
