import {
  Controller,
  Get,
  Param,
  Post,
  Delete,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CustomerHealthScoreService } from './customer-health-score.service.js';
import { CalculateHealthScoreDto } from './customer-health-score.dto.js';

@ApiTags('Customer Health Score')
@Controller('customers/:customerLifecycleId/health-score')
@UseGuards(JwtAuthGuard)
export class CustomerHealthScoreController {
  constructor(private readonly service: CustomerHealthScoreService) {}

  @Get()
  @ApiOperation({ summary: 'List customer health scores' })
  list(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.list(customerLifecycleId, request.user.sub, request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a customer health score' })
  get(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.get(id, request.user.sub, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Calculate customer health score' })
  calculate(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Body() dto: CalculateHealthScoreDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.calculate(
      customerLifecycleId,
      request.user.sub,
      dto,
      request.user.sub,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a customer health score' })
  remove(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.remove(id, request.user.sub, request.user.sub);
  }
}
