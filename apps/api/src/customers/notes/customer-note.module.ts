import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { OrganizationsModule } from '../../organizations/organizations.module.js';
import { CustomerAuditModule } from '../../audit/customer-audit.module.js';
import { CustomerNoteController } from './customer-note.controller.js';
import { CustomerNoteService } from './customer-note.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [CustomerNoteController],
  providers: [CustomerNoteService],
  exports: [CustomerNoteService],
})
export class CustomerNoteModule {}
