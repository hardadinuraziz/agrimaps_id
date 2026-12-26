import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { FinanceService } from './finance.service.js';
import { CryptoConversionService } from './crypto-conversion.service.js';

@ApiTags('Finance')
@Controller('finance')
export class FinanceController {
  constructor(
    private readonly financeService: FinanceService,
    private readonly cryptoConversionService: CryptoConversionService,
  ) {}

  @Get('cash-flow')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get cash flow summary for the authenticated user or organization' })
  async getCashFlow(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
    @Query('period') period: 'day' | 'week' | 'month' | 'year' = 'month',
  ) {
    return this.financeService.getCashFlowSummary(
      request.user.sub,
      organizationId,
      period,
    );
  }

  @Get('revenue-by-period')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get revenue broken down by period' })
  async getRevenueByPeriod(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
    @Query('period') period: 'day' | 'week' | 'month' | 'year' = 'month',
    @Query('months') monthsParam?: string,
  ) {
    return this.financeService.getRevenueByPeriod(
      request.user.sub,
      organizationId,
      period,
      monthsParam ? parseInt(monthsParam, 10) : 6,
    );
  }

  @Get('transactions')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get transaction history' })
  async getTransactionHistory(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
    @Query('skip') skipParam?: string,
    @Query('take') takeParam?: string,
  ) {
    return this.financeService.getTransactionHistory(
      request.user.sub,
      organizationId,
      skipParam ? parseInt(skipParam, 10) : 0,
      takeParam ? parseInt(takeParam, 10) : 50,
    );
  }

  @Get('platform-overview')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get platform-wide finance overview (ADMIN only)' })
  async getPlatformOverview(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.financeService.getPlatformFinanceOverview(request.user.sub);
  }

  @Post('convert')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Convert crypto asset to fiat currency' })
  async convertCryptoToFiat(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      fromAsset: string;
      fromAmount: number;
      toAsset: string;
      organizationId?: string;
    },
  ) {
    return this.cryptoConversionService.convertCryptoToFiat(
      request.user.sub,
      body.fromAsset,
      body.fromAmount,
      body.toAsset,
      body.organizationId,
    );
  }

  @Get('conversions')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get crypto conversion history' })
  async getConversions(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
    @Query('skip') skipParam?: string,
    @Query('take') takeParam?: string,
  ) {
    return this.cryptoConversionService.getConversionHistory(
      request.user.sub,
      organizationId,
      skipParam ? parseInt(skipParam, 10) : 0,
      takeParam ? parseInt(takeParam, 10) : 50,
    );
  }

  @Get('wallet-balances')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get crypto wallet balances' })
  async getWalletBalances(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.cryptoConversionService.getWalletBalances(
      request.user.sub,
      organizationId,
    );
  }
}
