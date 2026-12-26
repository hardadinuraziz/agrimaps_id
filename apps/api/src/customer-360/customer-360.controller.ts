import {
  Controller,
  Get,
  Query,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Customer360Service } from './customer-360.service.js';
import { Customer360QueryDto } from './customer-360.dto.js';

@ApiTags('Customer 360')
@Controller('customers/360')
@UseGuards(JwtAuthGuard)
export class Customer360Controller {
  constructor(private readonly service: Customer360Service) {}

  @Get(':customerLifecycleId')
  @ApiOperation({ summary: 'Get customer 360° dashboard data' })
  get(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Query() dto: Customer360QueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.getCustomer360(
      customerLifecycleId,
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Get()
  @ApiOperation({ summary: 'List customer 360° summaries' })
  list(
    @Query() dto: Customer360QueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.listCustomer360Summaries(
      request.user.sub,
      request.user.sub,
      dto,
    );
  }
}
