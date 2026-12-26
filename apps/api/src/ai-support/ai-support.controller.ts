import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AIService } from './ai-support.service.js';
import { AnalyzeTicketDto } from './ai-support.dto.js';

@ApiTags('AI Support Intelligence')
@Controller('support/ai')
@UseGuards(JwtAuthGuard)
export class AIController {
  constructor(private readonly service: AIService) {}

  @Post('analyze/:ticketId')
  @ApiOperation({ summary: 'Run AI analysis on a support ticket' })
  analyze(
    @Param('ticketId') ticketId: string,
    @Body() dto: AnalyzeTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.analyzeTicket(
      ticketId,
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Get('analysis/:ticketId')
  @ApiOperation({ summary: 'Get AI analysis history for a ticket' })
  getAnalysisHistory(
    @Param('ticketId') ticketId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.getAnalysisHistory(
      ticketId,
      request.user.sub,
      request.user.sub,
    );
  }
}
