import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { MdmController } from './mdm.controller.js';
import { MdmService } from './mdm.service.js';
import { CustomerController } from './customer.controller.js';
import { CustomerService } from './customer.service.js';
import { UnitOfMeasureController } from './unit-of-measure.controller.js';
import { UnitOfMeasureService } from './unit-of-measure.service.js';
import { CurrencyController } from './currency.controller.js';
import { CurrencyService } from './currency.service.js';
import { EquipmentController } from './equipment.controller.js';
import { EquipmentService } from './equipment.service.js';
import { MaterialController } from './material.controller.js';
import { MaterialService } from './material.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [
    MdmController,
    CustomerController,
    UnitOfMeasureController,
    CurrencyController,
    EquipmentController,
    MaterialController,
  ],
  providers: [
    MdmService,
    CustomerService,
    UnitOfMeasureService,
    CurrencyService,
    EquipmentService,
    MaterialService,
  ],
  exports: [MdmService, CustomerService],
})
export class MdmModule {}
