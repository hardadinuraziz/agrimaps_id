import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { CustomerAuditModule } from '../audit/customer-audit.module.js';
import { CustomerDocumentController } from './customer-document.controller.js';
import { CustomerDocumentService } from './customer-document.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [CustomerDocumentController],
  providers: [CustomerDocumentService],
  exports: [CustomerDocumentService],
})
export class CustomerDocumentModule {}
