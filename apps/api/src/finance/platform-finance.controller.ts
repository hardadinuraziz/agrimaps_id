import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { PlatformFinanceService } from './platform-finance.service.js';
import type { PlatformFinanceContext } from './platform-finance.service.js';
import type { CreateJournalEntryDto } from './general-ledger/journal-entry.service.js';

@ApiTags('Platform Finance')
@Controller('finance/platform')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class PlatformFinanceController {
  constructor(private readonly service: PlatformFinanceService) {}

  private ctx(request: AuthenticatedRequest): PlatformFinanceContext {
    return { userId: request.user.sub, userRole: request.user.role };
  }

  @Get('overview')
  @ApiOperation({ summary: 'Platform finance overview (revenue, expenses, net, cash, AR/AP)' })
  getOverview(@Req() request: AuthenticatedRequest) {
    return this.service.getOverview(this.ctx(request));
  }

  @Get('trial-balance')
  @ApiOperation({ summary: 'Platform trial balance as of a date' })
  getTrialBalance(
    @Req() request: AuthenticatedRequest,
    @Query('asOf') asOf?: string,
  ) {
    return this.service.getTrialBalance(this.ctx(request), asOf ? new Date(asOf) : undefined);
  }

  @Get('profit-and-loss')
  @ApiOperation({ summary: 'Platform profit and loss for a period' })
  getProfitAndLoss(
    @Req() request: AuthenticatedRequest,
    @Query('from') from: string,
    @Query('to') to: string,
  ) {
    return this.service.getProfitAndLoss(this.ctx(request), new Date(from), new Date(to));
  }

  @Get('balance-sheet')
  @ApiOperation({ summary: 'Platform balance sheet as of a date' })
  getBalanceSheet(
    @Req() request: AuthenticatedRequest,
    @Query('asOf') asOf?: string,
  ) {
    return this.service.getBalanceSheet(this.ctx(request), asOf ? new Date(asOf) : undefined);
  }

  @Get('cashflow')
  @ApiOperation({ summary: 'Platform cashflow (bank inflows/outflows) for a period' })
  getCashflow(
    @Req() request: AuthenticatedRequest,
    @Query('from') from: string,
    @Query('to') to: string,
  ) {
    return this.service.getCashflow(this.ctx(request), new Date(from), new Date(to));
  }

  @Get('revenue-by-source')
  @ApiOperation({ summary: 'Platform revenue grouped by product/plan/add-on/contract/service' })
  getRevenueBySource(
    @Req() request: AuthenticatedRequest,
    @Query('from') from: string,
    @Query('to') to: string,
  ) {
    return this.service.getRevenueBySource(this.ctx(request), new Date(from), new Date(to));
  }

  @Get('chart-of-accounts')
  @ApiOperation({ summary: 'Platform chart of accounts' })
  getChartOfAccounts(@Req() request: AuthenticatedRequest) {
    return this.service.getChartOfAccounts(this.ctx(request));
  }

  @Get('journal-entries')
  @ApiOperation({ summary: 'Platform journal entries' })
  getJournalEntries(
    @Req() request: AuthenticatedRequest,
    @Query('status') status?: string,
  ) {
    return this.service.getJournalEntries(this.ctx(request), status);
  }

  @Post('journal-entries')
  @ApiOperation({ summary: 'Create a platform journal entry (ADMIN)' })
  createJournalEntry(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateJournalEntryDto,
  ) {
    return this.service.createJournalEntry(this.ctx(request), body);
  }

  @Post('journal-entries/:id/post')
  @ApiOperation({ summary: 'Post a platform journal entry (ADMIN)' })
  postJournalEntry(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.service.postJournalEntry(this.ctx(request), id);
  }

  @Get('expenses')
  @ApiOperation({ summary: 'Platform expenses' })
  getExpenses(
    @Req() request: AuthenticatedRequest,
    @Query('status') status?: string,
    @Query('expenseCategoryId') expenseCategoryId?: string,
  ) {
    return this.service.getExpenses(this.ctx(request), { status, expenseCategoryId });
  }

  @Get('expense-categories')
  @ApiOperation({ summary: 'Platform expense categories' })
  getExpenseCategories(@Req() request: AuthenticatedRequest) {
    return this.service.getExpenseCategories(this.ctx(request));
  }

  @Get('receivables')
  @ApiOperation({ summary: 'Platform accounts receivable' })
  getReceivables(
    @Req() request: AuthenticatedRequest,
    @Query('status') status?: string,
  ) {
    return this.service.getReceivables(this.ctx(request), status);
  }

  @Get('payables')
  @ApiOperation({ summary: 'Platform accounts payable' })
  getPayables(
    @Req() request: AuthenticatedRequest,
    @Query('status') status?: string,
  ) {
    return this.service.getPayables(this.ctx(request), status);
  }

  @Get('audit-trail')
  @ApiOperation({ summary: 'Platform finance audit trail' })
  getAuditTrail(
    @Req() request: AuthenticatedRequest,
    @Query('entityType') entityType?: string,
    @Query('actorId') actorId?: string,
    @Query('take') takeParam?: string,
  ) {
    return this.service.getAuditTrail(this.ctx(request), {
      entityType,
      actorId,
      take: takeParam ? Number.parseInt(takeParam, 10) : undefined,
    });
  }

  @Get('tax-config')
  @ApiOperation({ summary: 'Platform tax configuration' })
  getTaxConfig(@Req() request: AuthenticatedRequest) {
    return this.service.getTaxConfig(this.ctx(request));
  }

  @Put('tax-config')
  @ApiOperation({ summary: 'Update platform tax configuration (ADMIN)' })
  updateTaxConfig(
    @Req() request: AuthenticatedRequest,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.updateTaxConfig(this.ctx(request), body);
  }
}