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
import { CustomerSuccessOpsService } from './customer-success-ops.service.js';
import {
  CreateCustomerSuccessPlanDto,
  UpdateCustomerSuccessPlanDto,
  CreateCustomerSuccessMilestoneDto,
  UpdateCustomerSuccessMilestoneDto,
  CreateCustomerSuccessTaskDto,
  UpdateCustomerSuccessTaskDto,
  CustomerSuccessTaskQueryDto,
} from './customer-success-ops.dto.js';

@ApiTags('Customer Success Operations')
@Controller('customer-success')
@UseGuards(JwtAuthGuard)
export class CustomerSuccessOpsController {
  constructor(private readonly service: CustomerSuccessOpsService) {}

  @Post('plans')
  @ApiOperation({ summary: 'Create a customer success plan' })
  createPlan(
    @Body() dto: CreateCustomerSuccessPlanDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.createPlan(
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Get('plans')
  @ApiOperation({ summary: 'List customer success plans' })
  listPlans(@Req() request: AuthenticatedRequest) {
    return this.service.listPlans(request.user.sub, request.user.sub);
  }

  @Get('plans/:id')
  @ApiOperation({ summary: 'Get a customer success plan' })
  getPlan(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.getPlan(id, request.user.sub, request.user.sub);
  }

  @Patch('plans/:id')
  @ApiOperation({ summary: 'Update a customer success plan' })
  updatePlan(
    @Param('id') id: string,
    @Body() dto: UpdateCustomerSuccessPlanDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.updatePlan(id, request.user.sub, request.user.sub, dto);
  }

  @Delete('plans/:id')
  @ApiOperation({ summary: 'Delete a customer success plan' })
  deletePlan(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.deletePlan(id, request.user.sub, request.user.sub);
  }

  @Post('milestones')
  @ApiOperation({ summary: 'Create a milestone' })
  createMilestone(
    @Body() dto: CreateCustomerSuccessMilestoneDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.createMilestone(
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Patch('milestones/:id')
  @ApiOperation({ summary: 'Update a milestone' })
  updateMilestone(
    @Param('id') id: string,
    @Body() dto: UpdateCustomerSuccessMilestoneDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.updateMilestone(id, request.user.sub, request.user.sub, dto);
  }

  @Post('tasks')
  @ApiOperation({ summary: 'Create a task' })
  createTask(
    @Body() dto: CreateCustomerSuccessTaskDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.createTask(
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Get('tasks')
  @ApiOperation({ summary: 'List tasks' })
  listTasks(
    @Query() dto: CustomerSuccessTaskQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.listTasks(
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Get('tasks/overdue')
  @ApiOperation({ summary: 'Get overdue tasks' })
  getOverdueTasks(@Req() request: AuthenticatedRequest) {
    return this.service.getOverdueTasks(
      request.user.sub,
      request.user.sub,
    );
  }

  @Patch('tasks/:id')
  @ApiOperation({ summary: 'Update a task' })
  updateTask(
    @Param('id') id: string,
    @Body() dto: UpdateCustomerSuccessTaskDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.updateTask(id, request.user.sub, request.user.sub, dto);
  }

  @Delete('tasks/:id')
  @ApiOperation({ summary: 'Delete a task' })
  deleteTask(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.deleteTask(id, request.user.sub, request.user.sub);
  }
}
