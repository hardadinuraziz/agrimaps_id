import {
  Controller,
  Get,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/auth-request.js';
import { FinancialPerformanceService } from './financial-performance.service.js';

@Controller('finance/performance')
@UseGuards(JwtAuthGuard)
export class FinancialPerformanceController {
  constructor(
    private readonly performance: FinancialPerformanceService,
  ) {}

  @Get('revenue')
  async getRevenuePerformance(
    @Req() request: AuthenticatedRequest,
    @Query() query: {
      organizationId: string;
      from: string;
      to: string;
      currency?: string;
      groupBy?: 'DAY' | 'WEEK' | 'MONTH' | 'QUARTER' | 'YEAR';
    },
  ) {
    return this.performance.getRevenuePerformance(
      query.organizationId,
      request.user.sub,
      {
        from: query.from,
        to: query.to,
        currency: query.currency,
        groupBy: query.groupBy,
      },
    );
  }

  @Get('expenses')
  async getExpensePerformance(
    @Req() request: AuthenticatedRequest,
    @Query() query: {
      organizationId: string;
      from: string;
      to: string;
      currency?: string;
      groupBy?: 'DAY' | 'WEEK' | 'MONTH' | 'QUARTER' | 'YEAR';
    },
  ) {
    return this.performance.getExpensePerformance(
      query.organizationId,
      request.user.sub,
      {
        from: query.from,
        to: query.to,
        currency: query.currency,
        groupBy: query.groupBy,
      },
    );
  }

  @Get('gross-margin')
  async getGrossMargin(
    @Req() request: AuthenticatedRequest,
    @Query() query: {
      organizationId: string;
      from: string;
      to: string;
      currency?: string;
    },
  ) {
    return this.performance.getGrossMargin(
      query.organizationId,
      request.user.sub,
      {
        from: query.from,
        to: query.to,
        currency: query.currency,
      },
    );
  }

  @Get('receivables/aging')
  async getAccountsReceivableAging(
    @Req() request: AuthenticatedRequest,
    @Query() query: {
      organizationId: string;
      asOf?: string;
      currency?: string;
    },
  ) {
    return this.performance.getAccountsReceivableAging(
      query.organizationId,
      request.user.sub,
      {
        asOf: query.asOf,
        currency: query.currency,
      },
    );
  }

  @Get('collection-rate')
  async getPaymentCollectionRate(
    @Req() request: AuthenticatedRequest,
    @Query() query: {
      organizationId: string;
      from: string;
      to: string;
      currency?: string;
    },
  ) {
    return this.performance.getPaymentCollectionRate(
      query.organizationId,
      request.user.sub,
      {
        from: query.from,
        to: query.to,
        currency: query.currency,
      },
    );
  }

  @Get('subscription-revenue')
  async getSubscriptionRevenue(
    @Req() request: AuthenticatedRequest,
    @Query() query: {
      organizationId: string;
      from: string;
      to: string;
      currency?: string;
    },
  ) {
    return this.performance.getSubscriptionRevenue(
      query.organizationId,
      request.user.sub,
      {
        from: query.from,
        to: query.to,
        currency: query.currency,
      },
    );
  }

  @Get('customer-profitability')
  async getCustomerProfitability(
    @Req() request: AuthenticatedRequest,
    @Query() query: {
      organizationId: string;
      from?: string;
      to?: string;
      currency?: string;
      take?: number;
    },
  ) {
    return this.performance.getCustomerProfitability(
      query.organizationId,
      request.user.sub,
      {
        from: query.from,
        to: query.to,
        currency: query.currency,
        take: query.take,
      },
    );
  }

  @Get('multi-currency')
  async getMultiCurrencyReport(
    @Req() request: AuthenticatedRequest,
    @Query() query: {
      organizationId: string;
      from: string;
      to: string;
      reportingCurrency: string;
    },
  ) {
    return this.performance.getMultiCurrencyReport(
      query.organizationId,
      request.user.sub,
      {
        from: query.from,
        to: query.to,
        reportingCurrency: query.reportingCurrency,
      },
    );
  }

  @Get('summary')
  async getFinancialPerformanceSummary(
    @Req() request: AuthenticatedRequest,
    @Query() query: {
      organizationId: string;
      from: string;
      to: string;
      currency?: string;
    },
  ) {
    return this.performance.getFinancialPerformanceSummary(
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
