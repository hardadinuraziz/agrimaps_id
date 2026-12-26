import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CustomerIntelligenceService } from './customer-intelligence.service.js';
import {
  CalculateIntelligenceDto,
  CustomerIntelligenceQueryDto,
} from './customer-intelligence.dto.js';

@ApiTags('Customer Intelligence')
@Controller('customers/intelligence')
@UseGuards(JwtAuthGuard)
export class CustomerIntelligenceController {
  constructor(private readonly service: CustomerIntelligenceService) {}

  @Post(':customerLifecycleId/calculate')
  @ApiOperation({ summary: 'Calculate customer intelligence' })
  calculate(
    @Param('customerLifecycleId') customerLifecycleId: string,
    @Body() dto: CalculateIntelligenceDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.calculateIntelligence(
      customerLifecycleId,
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Get()
  @ApiOperation({ summary: 'List intelligence snapshots' })
  list(
    @Query() dto: CustomerIntelligenceQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.listIntelligenceSnapshots(
      request.user.sub,
      request.user.sub,
      dto,
    );
  }

  @Get('at-risk')
  @ApiOperation({ summary: 'Get at-risk customers' })
  atRisk(@Req() request: AuthenticatedRequest) {
    return this.service.getAtRiskCustomers(
      request.user.sub,
      request.user.sub,
    );
  }
}
