import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { SupportTicketService } from './support-ticket.service.js';
import {
  CreateSupportTicketDto,
  UpdateSupportTicketDto,
  AssignSupportTicketDto,
} from './support-ticket.dto.js';

@ApiTags('Support Tickets')
@Controller('support/tickets')
@UseGuards(JwtAuthGuard)
export class SupportTicketController {
  constructor(private readonly service: SupportTicketService) {}

  @Get()
  @ApiOperation({ summary: 'List support tickets' })
  list(@Req() request: AuthenticatedRequest) {
    return this.service.list(request.user.sub, request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a support ticket' })
  get(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.get(id, request.user.sub, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create a support ticket' })
  create(
    @Body() dto: CreateSupportTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.create(request.user.sub, dto, request.user.sub);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a support ticket' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateSupportTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.update(
      id,
      request.user.sub,
      dto,
      request.user.sub,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a support ticket' })
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.remove(id, request.user.sub, request.user.sub);
  }

  @Patch(':id/assign')
  @ApiOperation({ summary: 'Assign support ticket' })
  assign(
    @Param('id') id: string,
    @Body() dto: AssignSupportTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.assignTicket(
      id,
      request.user.sub,
      dto.assigneeId,
      request.user.sub,
    );
  }

  @Patch(':id/resolve')
  @ApiOperation({ summary: 'Resolve support ticket' })
  resolve(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.resolveTicket(id, request.user.sub, request.user.sub);
  }

  @Patch(':id/close')
  @ApiOperation({ summary: 'Close support ticket' })
  close(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.closeTicket(id, request.user.sub, request.user.sub);
  }
}
