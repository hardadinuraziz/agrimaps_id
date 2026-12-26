import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CustomerAuditService } from './customer-audit.service.js';

@Module({
  imports: [PrismaModule],
  providers: [CustomerAuditService],
  exports: [CustomerAuditService],
})
export class CustomerAuditModule {}
