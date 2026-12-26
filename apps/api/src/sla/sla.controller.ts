import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { SLAPolicyService } from './sla.service.js';
import {
  CreateSLAPolicyDto,
  UpdateSLAPolicyDto,
  SLAPolicyQueryDto,
  CreateSLACalendarDto,
  SLAEventQueryDto,
} from './sla.dto.js';

@ApiTags('SLA Management')
@Controller('sla')
@UseGuards(JwtAuthGuard)
export class SLAPolicyController {
  constructor(private readonly service: SLAPolicyService) {}

  @Post('policies')
  @ApiOperation({ summary: 'Create an SLA policy' })
  createPolicy(
    @Body() dto: CreateSLAPolicyDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.createPolicy(
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Get('policies')
  @ApiOperation({ summary: 'List SLA policies' })
  listPolicies(
    @Query() dto: SLAPolicyQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.listPolicies(
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Get('policies/:id')
  @ApiOperation({ summary: 'Get an SLA policy' })
  getPolicy(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.getPolicy(id, request.user.sub, request.user.sub);
  }

  @Patch('policies/:id')
  @ApiOperation({ summary: 'Update an SLA policy' })
  updatePolicy(
    @Param('id') id: string,
    @Body() dto: UpdateSLAPolicyDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.updatePolicy(id, request.user.sub, request.user.sub, dto);
  }

  @Delete('policies/:id')
  @ApiOperation({ summary: 'Delete an SLA policy' })
  deletePolicy(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.deletePolicy(id, request.user.sub, request.user.sub);
  }

  @Post('calendar')
  @ApiOperation({ summary: 'Create SLA calendar entry' })
  createCalendarEntry(
    @Body() dto: CreateSLACalendarDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.createCalendarEntry(
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Get('calendar')
  @ApiOperation({ summary: 'List SLA calendar entries' })
  listCalendarEntries(@Req() request: AuthenticatedRequest) {
    return this.service.listCalendarEntries(
      request.user.sub,
      request.user.sub,
    );
  }

  @Get('tickets/:ticketId/sla')
  @ApiOperation({ summary: 'Get SLA calculation for a ticket' })
  getSlaForTicket(
    @Param('ticketId') ticketId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.getSLAForTicket(
      ticketId,
      request.user.sub,
      request.user.sub,
    );
  }

  @Get('breaches')
  @ApiOperation({ summary: 'Detect SLA breaches' })
  detectSlaBreaches(@Req() request: AuthenticatedRequest) {
    return this.service.detectSlaBreaches(
      request.user.sub,
      request.user.sub,
    );
  }

  @Get('performance')
  @ApiOperation({ summary: 'Get SLA performance metrics' })
  getSlaPerformance(@Req() request: AuthenticatedRequest) {
    return this.service.getSlaPerformance(
      request.user.sub,
      request.user.sub,
    );
  }

  @Get('events')
  @ApiOperation({ summary: 'List SLA events' })
  listSlaEvents(
    @Query() dto: SLAEventQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.listSlaEvents(
      request.user.sub,
      request.user.sub,
      dto,
    );
  }
}
