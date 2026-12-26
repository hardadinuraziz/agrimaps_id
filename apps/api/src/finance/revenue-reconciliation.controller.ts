import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { RevenueReconciliationService } from './revenue-reconciliation.service.js';
import { ReconcileTransactionDto } from './dto/revenue-reconciliation.dto.js';

@ApiTags('Revenue Reconciliation')
@Controller('finance/reconciliation')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class RevenueReconciliationController {
  constructor(
    private readonly reconciliation: RevenueReconciliationService,
  ) {}

  @Post('reconcile')
  @ApiOperation({ summary: 'Create or update a reconciliation entry for a provider transaction' })
  @ApiBody({ type: ReconcileTransactionDto })
  async reconcile(
    @Body() dto: ReconcileTransactionDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.reconciliation.reconcileTransaction(request.user.sub, {
      providerTransactionId: dto.providerTransactionId,
      provider: dto.provider,
      grossAmountMinor: dto.grossAmountMinor ?? 0,
      providerFeeMinor: dto.providerFeeMinor ?? 0,
      currency: dto.currency,
      settlementDate: dto.settlementDate,
      invoiceId: dto.invoiceId,
      paymentId: dto.paymentId,
      notes: dto.notes,
    });
  }

  @Get()
  @ApiOperation({ summary: 'List reconciliation entries' })
  async list(
    @Req() request: AuthenticatedRequest,
    @Query('provider') provider?: string,
    @Query('status') status?: 'PENDING' | 'MATCHED' | 'UNMATCHED' | 'RESOLVED',
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.reconciliation.listReconciliations({
      provider,
      status,
      skip: skip ? parseInt(skip, 10) : undefined,
      take: take ? parseInt(take, 10) : undefined,
    });
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get reconciliation summary with totals by status and provider' })
  async summary() {
    return this.reconciliation.getReconciliationSummary();
  }

  @Post(':id/resolve')
  @ApiOperation({ summary: 'Mark a reconciliation entry as RESOLVED' })
  async resolve(
    @Req() request: AuthenticatedRequest,
    @Body() body: { entryId: string; notes?: string },
  ) {
    return this.reconciliation.resolveReconciliation(
      request.user.sub,
      body.entryId,
      body.notes,
    );
  }
}
