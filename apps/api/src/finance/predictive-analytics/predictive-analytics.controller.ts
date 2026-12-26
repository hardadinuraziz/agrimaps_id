import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth-request.js';
import { PredictiveAnalyticsService } from './predictive-analytics.service.js';

@Controller('finance/predictive')
@UseGuards(JwtAuthGuard)
export class PredictiveAnalyticsController {
  constructor(
    private readonly predictive: PredictiveAnalyticsService,
  ) {}

  @Post('churn-risk')
  async getChurnRisk(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      subscriptionId?: string;
      includeAll?: boolean;
    },
  ) {
    return this.predictive.getChurnRisk(
      body.organizationId,
      request.user.sub,
      {
        subscriptionId: body.subscriptionId,
        includeAll: body.includeAll,
      },
    );
  }

  @Post('renewal-likelihood')
  async getRenewalLikelihood(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      subscriptionId?: string;
    },
  ) {
    return this.predictive.getRenewalLikelihood(
      body.organizationId,
      request.user.sub,
      {
        subscriptionId: body.subscriptionId,
      },
    );
  }

  @Post('revenue-anomaly')
  async getRevenueAnomalies(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      from: string;
      to: string;
      currency?: string;
      sensitivity?: number;
    },
  ) {
    return this.predictive.getRevenueAnomalies(
      body.organizationId,
      request.user.sub,
      {
        from: body.from,
        to: body.to,
        currency: body.currency,
        sensitivity: body.sensitivity,
      },
    );
  }

  @Post('inventory-demand')
  async getInventoryDemand(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      materialId?: string;
      from?: string;
      to?: string;
      forecastWeeks?: number;
    },
  ) {
    return this.predictive.getInventoryDemand(
      body.organizationId,
      request.user.sub,
      {
        materialId: body.materialId,
        from: body.from,
        to: body.to,
        forecastWeeks: body.forecastWeeks,
      },
    );
  }

  @Post('stockout-risk')
  async getStockoutRisk(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      includeAll?: boolean;
    },
  ) {
    return this.predictive.getStockoutRisk(
      body.organizationId,
      request.user.sub,
      {
        includeAll: body.includeAll,
      },
    );
  }

  @Post('sla-breach-risk')
  async getSLABreachRisk(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      ticketId?: string;
      includeAll?: boolean;
    },
  ) {
    return this.predictive.getSLABreachRisk(
      body.organizationId,
      request.user.sub,
      {
        ticketId: body.ticketId,
        includeAll: body.includeAll,
      },
    );
  }

  @Get('overview')
  async getPredictiveOverview(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.predictive.getPredictiveOverview(organizationId, request.user.sub, {});
  }
}
