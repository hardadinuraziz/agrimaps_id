import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ExecutiveDashboardService } from './executive-dashboard.service.js';

@ApiTags('Executive Dashboard')
@Controller('analytics/executive/dashboard')
@UseGuards(JwtAuthGuard)
export class ExecutiveDashboardController {
  constructor(private readonly service: ExecutiveDashboardService) {}

  @Get()
  @ApiOperation({ summary: 'Get executive dashboard metrics' })
  getDashboard(@Req() request: AuthenticatedRequest) {
    return this.service.getDashboard(
      request.user.sub,
      request.user.sub,
    );
  }
}
