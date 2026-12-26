import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CustomerLifecycleService } from './customer-lifecycle.service.js';
import {
  CreateCustomerLifecycleDto,
  UpdateLifecycleStageDto,
} from './customer-lifecycle.dto.js';

@ApiTags('Customer Lifecycle')
@Controller('customers/lifecycle')
@UseGuards(JwtAuthGuard)
export class CustomerLifecycleController {
  constructor(private readonly service: CustomerLifecycleService) {}

  @Get()
  @ApiOperation({ summary: 'List customer lifecycles' })
  list(@Req() request: AuthenticatedRequest) {
    return this.service.list(request.user.sub, request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a customer lifecycle by ID' })
  get(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.get(id, request.user.sub, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create a customer lifecycle' })
  create(
    @Body() dto: CreateCustomerLifecycleDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.create(request.user.sub, dto, request.user.sub);
  }

  @Patch(':id/stage')
  @ApiOperation({ summary: 'Update lifecycle stage' })
  updateStage(
    @Param('id') id: string,
    @Body() dto: UpdateLifecycleStageDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.updateStage(
      id,
      request.user.sub,
      dto.stage,
      request.user.sub,
    );
  }

  @Patch(':id/advance')
  @ApiOperation({ summary: 'Advance lifecycle to next stage' })
  advanceStage(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.advanceStage(id, request.user.sub, request.user.sub);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a customer lifecycle' })
  remove(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.remove(id, request.user.sub, request.user.sub);
  }
}
