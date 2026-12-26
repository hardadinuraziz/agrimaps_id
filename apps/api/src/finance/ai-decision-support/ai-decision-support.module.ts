import { Module } from '@nestjs/common';
import { AIDecisionSupportController } from './ai-decision-support.controller.js';
import { AIDecisionSupportService } from './ai-decision-support.service.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { OrganizationsModule } from '../../organizations/organizations.module.js';

@Module({
  imports: [PrismaModule, OrganizationsModule],
  controllers: [AIDecisionSupportController],
  providers: [AIDecisionSupportService],
  exports: [AIDecisionSupportService],
})
export class AIDecisionSupportModule {}
