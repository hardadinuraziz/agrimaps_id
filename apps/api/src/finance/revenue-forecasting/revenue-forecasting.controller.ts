import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth-request.js';
import { RevenueForecastingService } from './revenue-forecasting.service.js';

@Controller('finance/forecasting')
@UseGuards(JwtAuthGuard)
export class RevenueForecastingController {
  constructor(
    private readonly forecasting: RevenueForecastingService,
  ) {}

  @Post('revenue')
  async createRevenueForecast(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      from: string;
      to: string;
      method?: 'MOVING_AVERAGE' | 'LINEAR_GROWTH' | 'SUBSCRIPTION_BASED' | 'SEASONAL';
      scenario?: 'CONSERVATIVE' | 'MODERATE' | 'OPTIMISTIC';
      currency?: string;
      groupBy?: 'MONTH' | 'QUARTER';
      growthRate?: number;
    },
  ) {
    return this.forecasting.createRevenueForecast(
      body.organizationId,
      request.user.sub,
      {
        from: body.from,
        to: body.to,
        method: body.method,
        scenario: body.scenario,
        currency: body.currency,
        groupBy: body.groupBy,
        growthRate: body.growthRate,
      },
    );
  }

  @Get('revenue')
  async listRevenueForecasts(
    @Req() request: AuthenticatedRequest,
    @Query() query: {
      organizationId: string;
      from?: string;
      to?: string;
      method?: 'MOVING_AVERAGE' | 'LINEAR_GROWTH' | 'SUBSCRIPTION_BASED' | 'SEASONAL';
      scenario?: 'CONSERVATIVE' | 'MODERATE' | 'OPTIMISTIC';
      currency?: string;
      skip?: number;
      take?: number;
    },
  ) {
    return this.forecasting.listRevenueForecasts(
      query.organizationId,
      request.user.sub,
      {
        from: query.from,
        to: query.to,
        method: query.method,
        scenario: query.scenario,
        currency: query.currency,
        skip: query.skip,
        take: query.take,
      },
    );
  }

  @Get('revenue/:forecastId')
  async getRevenueForecast(
    @Req() request: AuthenticatedRequest,
    @Param('forecastId') forecastId: string,
    @Query('organizationId') organizationId: string,
  ) {
    return this.forecasting.getRevenueForecast(
      organizationId,
      request.user.sub,
      forecastId,
    );
  }

  @Post('revenue/:forecastId/accuracy')
  async recordForecastAccuracy(
    @Req() request: AuthenticatedRequest,
    @Param('forecastId') forecastId: string,
    @Query('organizationId') organizationId: string,
    @Body() body: {
      actualRevenue: number;
      measuredAt: string;
    },
  ) {
    return this.forecasting.recordForecastAccuracy(
      organizationId,
      request.user.sub,
      {
        forecastId,
        actualRevenue: body.actualRevenue,
        measuredAt: body.measuredAt,
      },
    );
  }

  @Get('subscription')
  async getSubscriptionForecast(
    @Req() request: AuthenticatedRequest,
    @Query() query: {
      organizationId: string;
      from: string;
      to: string;
      currency?: string;
      includeChurn?: boolean;
      churnRate?: number;
    },
  ) {
    return this.forecasting.getSubscriptionForecast(
      query.organizationId,
      request.user.sub,
      {
        from: query.from,
        to: query.to,
        currency: query.currency,
        includeChurn: query.includeChurn,
        churnRate: query.churnRate,
      },
    );
  }

  @Get('actual-vs-forecast')
  async getActualVsForecast(
    @Req() request: AuthenticatedRequest,
    @Query() query: {
      organizationId: string;
      from: string;
      to: string;
      currency?: string;
    },
  ) {
    return this.forecasting.getActualVsForecast(
      query.organizationId,
      request.user.sub,
      {
        from: query.from,
        to: query.to,
        currency: query.currency,
      },
    );
  }
}
