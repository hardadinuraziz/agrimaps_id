import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { CustomerAuditModule } from '../audit/customer-audit.module.js';
import { SupportTicketCommentController } from './support-ticket-comment.controller.js';
import { SupportTicketCommentService } from './support-ticket-comment.service.js';

@Module({
  imports: [PrismaModule, OrganizationsModule, CustomerAuditModule],
  controllers: [SupportTicketCommentController],
  providers: [SupportTicketCommentService],
  exports: [SupportTicketCommentService],
})
export class SupportTicketCommentModule {}
