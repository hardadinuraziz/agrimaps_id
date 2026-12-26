import {
  Controller,
  Get,
  Param,
  Post,
  Patch,
  Delete,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { SupportTicketCommentService } from './support-ticket-comment.service.js';
import { CreateSupportTicketCommentDto } from './support-ticket-comment.dto.js';

@ApiTags('Support Ticket Comments')
@Controller('support/tickets/:ticketId/comments')
@UseGuards(JwtAuthGuard)
export class SupportTicketCommentController {
  constructor(private readonly service: SupportTicketCommentService) {}

  @Get()
  @ApiOperation({ summary: 'List support ticket comments' })
  list(
    @Param('ticketId') ticketId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.list(ticketId, request.user.sub, request.user.role);
  }

  @Post()
  @ApiOperation({ summary: 'Create a support ticket comment' })
  create(
    @Param('ticketId') ticketId: string,
    @Body() dto: CreateSupportTicketCommentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.create(
      ticketId,
      request.user.sub,
      dto,
      request.user.sub,
      request.user.role,
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a support ticket comment' })
  update(
    @Param('ticketId') ticketId: string,
    @Param('id') id: string,
    @Body() dto: CreateSupportTicketCommentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.update(
      id,
      request.user.sub,
      dto,
      request.user.sub,
      request.user.role,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a support ticket comment' })
  remove(
    @Param('ticketId') ticketId: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.remove(id, request.user.sub, request.user.role);
  }
}
