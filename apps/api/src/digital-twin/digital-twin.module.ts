import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { GisModule } from '../gis/gis.module.js';
import { DigitalTwinController } from './digital-twin.controller.js';
import { DigitalTwinService } from './digital-twin.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, GisModule],
  controllers: [DigitalTwinController],
  providers: [DigitalTwinService],
  exports: [DigitalTwinService],
})
export class DigitalTwinModule {}
