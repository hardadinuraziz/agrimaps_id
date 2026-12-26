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
import { WorkOrderService } from './services/work-order.service.js';

@ApiTags('Agriculture - Work Orders')
@Controller('agriculture/work-orders')
@UseGuards(JwtAuthGuard)
export class WorkOrderController {
  constructor(private readonly workOrder: WorkOrderService) {}

  @Post()
  @ApiOperation({ summary: 'Create a work order' })
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      fieldId?: string;
      title: string;
      description?: string;
      status?: string;
      priority?: string;
      scheduledDate?: string;
      assignedToId?: string;
      cost?: number;
    },
  ) {
    return this.workOrder.create(body, request.user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'List work orders' })
  async list(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('fieldId') fieldId?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('assignedToId') assignedToId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.workOrder.list(
      {
        organizationId,
        fieldId,
        status,
        priority,
        assignedToId,
        page: page ? parseInt(page, 10) : undefined,
        limit: limit ? parseInt(limit, 10) : undefined,
      },
      request.user.sub,
    );
  }

  @Get(':workOrderId')
  @ApiOperation({ summary: 'Get a work order by ID' })
  async getOne(
    @Req() request: AuthenticatedRequest,
    @Param('workOrderId') workOrderId: string,
  ) {
    return this.workOrder.getOne(workOrderId, request.user.sub);
  }

  @Put(':workOrderId')
  @ApiOperation({ summary: 'Update a work order' })
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('workOrderId') workOrderId: string,
    @Body() body: {
      title?: string;
      description?: string;
      status?: string;
      priority?: string;
      scheduledDate?: string;
      completedDate?: string;
      assignedToId?: string;
      cost?: number;
    },
  ) {
    return this.workOrder.update(workOrderId, body, request.user.sub);
  }

  @Delete(':workOrderId')
  @ApiOperation({ summary: 'Delete a work order' })
  async deleteWorkOrder(
    @Req() request: AuthenticatedRequest,
    @Param('workOrderId') workOrderId: string,
  ) {
    return this.workOrder.deleteWorkOrder(workOrderId, request.user.sub);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get work order statistics' })
  async getStats(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.workOrder.getStats(organizationId, request.user.sub);
  }
}
