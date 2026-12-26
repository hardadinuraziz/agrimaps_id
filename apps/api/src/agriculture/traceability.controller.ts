import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Delete,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { TraceabilityService } from './services/traceability.service.js';

@ApiTags('Agriculture - Traceability')
@Controller('agriculture/traceability')
@UseGuards(JwtAuthGuard)
export class TraceabilityController {
  constructor(private readonly traceability: TraceabilityService) {}

  @Post('batches')
  @ApiOperation({ summary: 'Create a traceability batch' })
  async createBatch(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      cropCycleId?: string;
      batchCode: string;
      productName: string;
      quantity?: number;
      unit?: string;
      status?: string;
    },
  ) {
    return this.traceability.createBatch(body, request.user.sub);
  }

  @Get('batches')
  @ApiOperation({ summary: 'List traceability batches' })
  async listBatches(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('cropCycleId') cropCycleId?: string,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.traceability.listBatches(
      {
        organizationId,
        cropCycleId,
        status,
        startDate,
        endDate,
        page: page ? parseInt(page, 10) : undefined,
        limit: limit ? parseInt(limit, 10) : undefined,
      },
      request.user.sub,
    );
  }

  @Get('batches/:batchId')
  @ApiOperation({ summary: 'Get a traceability batch by ID' })
  async getBatch(
    @Req() request: AuthenticatedRequest,
    @Param('batchId') batchId: string,
  ) {
    return this.traceability.getBatch(batchId, request.user.sub);
  }

  @Put('batches/:batchId')
  @ApiOperation({ summary: 'Update a traceability batch' })
  async updateBatch(
    @Req() request: AuthenticatedRequest,
    @Param('batchId') batchId: string,
    @Body() body: {
      cropCycleId?: string;
      batchCode?: string;
      productName?: string;
      quantity?: number;
      unit?: string;
      status?: string;
    },
  ) {
    return this.traceability.updateBatch(batchId, body, request.user.sub);
  }

  @Delete('batches/:batchId')
  @ApiOperation({ summary: 'Delete a traceability batch' })
  async deleteBatch(
    @Req() request: AuthenticatedRequest,
    @Param('batchId') batchId: string,
  ) {
    return this.traceability.deleteBatch(batchId, request.user.sub);
  }

  @Post('batches/:batchId/events')
  @ApiOperation({ summary: 'Add a traceability event to a batch' })
  async addEvent(
    @Req() request: AuthenticatedRequest,
    @Param('batchId') batchId: string,
    @Body() body: {
      eventType: string;
      location?: string;
      actorId?: string;
      notes?: string;
      evidenceUrl?: string;
      metadata?: any;
    },
  ) {
    return this.traceability.addEvent(batchId, body, request.user.sub);
  }

  @Get('batches/:batchId/events')
  @ApiOperation({ summary: 'List traceability events for a batch' })
  async listEvents(
    @Req() request: AuthenticatedRequest,
    @Param('batchId') batchId: string,
  ) {
    return this.traceability.listEvents(batchId, request.user.sub);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get traceability statistics' })
  async getStats(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.traceability.getStats(organizationId, request.user.sub);
  }
}
