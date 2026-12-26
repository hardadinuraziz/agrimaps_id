import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { BankConnectionService } from '../bank/bank-connection.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ChartOfAccountsService } from '../finance/general-ledger/chart-of-accounts.service.js';
import { JournalEntryService } from '../finance/general-ledger/journal-entry.service.js';
import { AccountingPeriodService } from '../finance/general-ledger/accounting-period.service.js';
import { BankReconciliationService } from '../finance/reconciliation/bank-reconciliation.service.js';
import { ExchangeRateService } from '../finance/multi-currency/exchange-rate.service.js';
import { FinanceEntitlementService } from '../billing/finance-entitlement.service.js';
import { CryptoLedgerService } from './crypto-ledger/crypto-ledger.service.js';
import { FinanceScopeService } from './finance-scope.service.js';
import { CustomerFinanceService } from './customer-finance.service.js';
import { AgriculturalFinanceService } from './agricultural-finance.service.js';

@Controller('finance')
@UseGuards(JwtAuthGuard)
export class FinanceController {
  constructor(
    private readonly bankConnectionService: BankConnectionService,
    private readonly chartOfAccountsService: ChartOfAccountsService,
    private readonly journalEntryService: JournalEntryService,
    private readonly accountingPeriodService: AccountingPeriodService,
    private readonly bankReconciliationService: BankReconciliationService,
    private readonly exchangeRateService: ExchangeRateService,
    private readonly financeEntitlementService: FinanceEntitlementService,
    private readonly cryptoLedgerService: CryptoLedgerService,
    private readonly financeScopeService: FinanceScopeService,
    private readonly customerFinance: CustomerFinanceService,
    private readonly agriculturalFinance: AgriculturalFinanceService,
    private readonly prisma: PrismaService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  /**
   * Verifies the caller is allowed to access the given finance entity
   * (PLATFORM -> ADMIN, ORGANIZATION -> member). Throws otherwise.
   */
  private async assertEntityAccess(request: AuthenticatedRequest, financeEntityId: string) {
    await this.financeScopeService.assertCanAccess(
      request.user.sub,
      request.user.role,
      financeEntityId,
    );
  }

  @Get('overview')
  async getOverview(@Req() request: AuthenticatedRequest) {
    const connections =
      (await this.bankConnectionService.listConnections(request.user.sub)) as {
        connectionStatus: string;
        bankAccounts: { balance: number }[];
      }[];

    const activeConnections = connections.filter(
      (c: { connectionStatus: string }) => c.connectionStatus === 'ACTIVE',
    ).length;

    let totalBookBalance = 0;
    let totalStatementBalance = 0;

    for (const conn of connections) {
      for (const acc of conn.bankAccounts) {
        totalBookBalance += acc.balance;
        totalStatementBalance += acc.balance;
      }
    }

    const reconciliations =
      (await this.bankReconciliationService.findAll(request.user.sub)) as {
        status: string;
      }[];
    const pendingReconciliations = reconciliations.filter(
      (r: { status: string }) => r.status === 'OPEN',
    ).length;

    return {
      totalBankConnections: connections.length,
      activeBankConnections: activeConnections,
      pendingReconciliations,
      totalBookBalance,
      totalStatementBalance,
      unreconciledAmount: totalStatementBalance - totalBookBalance,
    };
  }

  @Get('bank-connections')
  async listBankConnections(@Req() request: AuthenticatedRequest) {
    return this.bankConnectionService.listConnections(request.user.sub);
  }

  @Post('bank-connections/connect')
  async connectBank(
    @Req() request: AuthenticatedRequest,
    @Body() body: { provider: string; redirectUrl: string; financeEntityId?: string },
  ) {
    const financeEntityId = body.financeEntityId || '';
    if (financeEntityId) {
      await this.assertEntityAccess(request, financeEntityId);
    }

    return this.bankConnectionService.connectBank(
      request.user.sub,
      financeEntityId,
      body.provider,
      body.redirectUrl,
    );
  }

  @Post('bank-connections/:id/revoke')
  async revokeBankConnection(
    @Req() request: AuthenticatedRequest,
    @Param('id') connectionId: string,
  ) {
    return this.bankConnectionService.revokeConnection(
      request.user.sub,
      connectionId,
    );
  }

  @Get('reconciliations')
  async listReconciliations(@Req() request: AuthenticatedRequest) {
    return this.bankReconciliationService.findAll(request.user.sub);
  }

  @Get('journal-entries')
  async listJournalEntries(@Req() request: AuthenticatedRequest) {
    return this.journalEntryService.findAll(request.user.sub);
  }

  @Get('chart-of-accounts')
  async listChartOfAccounts(
    @Req() request: AuthenticatedRequest,
    @Query('financeEntityId') financeEntityId?: string,
  ) {
    if (!financeEntityId) {
      return [];
    }
    await this.assertEntityAccess(request, financeEntityId);
    return this.chartOfAccountsService.findAll(financeEntityId);
  }

  @Get('exchange-rates')
  async listExchangeRates(@Query('baseCurrency') baseCurrency?: string) {
    return this.exchangeRateService.listRates(baseCurrency);
  }

  @Get('entitlements')
  async getFinanceEntitlements(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.financeEntitlementService.getFinanceEntitlements(
      request.user.sub,
      organizationId,
    );
  }

  @Get('entitlements/:key')
  async checkFinanceEntitlement(
    @Req() request: AuthenticatedRequest,
    @Param('key') key: string,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.financeEntitlementService.checkFinanceEntitlement(
      request.user.sub,
      { key, organizationId },
    );
  }

  @Get('entitlements/account-limit')
  async checkFinanceAccountLimit(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.financeEntitlementService.checkFinanceAccountLimit(
      request.user.sub,
      organizationId,
    );
  }

  @Get('ai-credits')
  async getAICreditBalance(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.financeEntitlementService.getAICreditBalance(
      request.user.sub,
      organizationId,
    );
  }

  @Post('ai-credits/reserve')
  async reserveAICredits(
    @Req() request: AuthenticatedRequest,
    @Body() body: { estimatedCredits: number; organizationId?: string; ttlSeconds?: number },
  ) {
    return this.financeEntitlementService.reserveAICredits(request.user.sub, {
      estimatedCredits: body.estimatedCredits,
      organizationId: body.organizationId,
      ttlSeconds: body.ttlSeconds,
    });
  }

  @Post('ai-credits/:reservedId/commit')
  async commitAICredits(
    @Req() request: AuthenticatedRequest,
    @Param('reservedId') reservedId: string,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.financeEntitlementService.commitAICredits(
      request.user.sub,
      reservedId,
      organizationId,
    );
  }

  @Post('ai-credits/:reservedId/release')
  async releaseAICredits(
    @Req() request: AuthenticatedRequest,
    @Param('reservedId') reservedId: string,
    @Body() body: { quantity: number },
    @Query('organizationId') organizationId?: string,
  ) {
    return this.financeEntitlementService.releaseAICredits(
      request.user.sub,
      reservedId,
      body.quantity,
      organizationId,
    );
  }

  @Post('finance-accounts/increment')
  async incrementFinanceAccountCount(
    @Req() request: AuthenticatedRequest,
    @Body() body: { organizationId?: string; quantity?: number },
    @Query('organizationId') queryOrgId?: string,
  ) {
    return this.financeEntitlementService.incrementFinanceAccountCount(
      request.user.sub,
      body.organizationId || queryOrgId,
      body.quantity ?? 1,
    );
  }

  @Post('finance-accounts/decrement')
  async decrementFinanceAccountCount(
    @Req() request: AuthenticatedRequest,
    @Body() body: { organizationId?: string; quantity?: number },
    @Query('organizationId') queryOrgId?: string,
  ) {
    return this.financeEntitlementService.decrementFinanceAccountCount(
      request.user.sub,
      body.organizationId || queryOrgId,
      body.quantity ?? 1,
    );
  }

  @Get('crypto/assets')
  async listCryptoAssets() {
    return this.cryptoLedgerService.listCryptoAssets();
  }

  @Post('crypto/assets')
  async createCryptoAsset(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      symbol: string;
      name: string;
      network: string;
      chainId?: number;
      contractAddress?: string;
      decimals?: number;
    },
  ) {
    return this.cryptoLedgerService.createCryptoAsset({
      symbol: body.symbol,
      name: body.name,
      network: body.network,
      chainId: body.chainId,
      contractAddress: body.contractAddress,
      decimals: body.decimals,
    });
  }

  @Get('crypto/wallets')
  async listCryptoWallets(
    @Req() request: AuthenticatedRequest,
    @Query('financeEntityId') financeEntityId?: string,
  ) {
    if (!financeEntityId) {
      return [];
    }
    await this.assertEntityAccess(request, financeEntityId);
    return this.cryptoLedgerService.listWalletReferences(financeEntityId);
  }

  @Post('crypto/wallets')
  async createCryptoWallet(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      financeEntityId: string;
      cryptoAssetId: string;
      walletAddress: string;
      label?: string;
    },
  ) {
    await this.assertEntityAccess(request, body.financeEntityId);
    return this.cryptoLedgerService.createWalletReference({
      financeEntityId: body.financeEntityId,
      cryptoAssetId: body.cryptoAssetId,
      walletAddress: body.walletAddress,
      label: body.label,
    });
  }

  @Get('crypto/transactions')
  async listCryptoTransactions(
    @Req() request: AuthenticatedRequest,
    @Query('financeEntityId') financeEntityId?: string,
    @Query('asset') asset?: string,
    @Query('transactionType') transactionType?: string,
    @Query('isInternalTransfer') isInternalTransfer?: string,
  ) {
    if (!financeEntityId) {
      return [];
    }
    await this.assertEntityAccess(request, financeEntityId);
    return this.cryptoLedgerService.listCryptoTransactions(
      financeEntityId,
      asset,
      transactionType,
      isInternalTransfer === 'true' ? true : isInternalTransfer === 'false' ? false : undefined,
    );
  }

  @Post('crypto/transactions')
  async createCryptoTransaction(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      financeEntityId: string;
      cryptoWalletReferenceId?: string;
      transactionType: string;
      asset: string;
      network: string;
      quantity: number;
      acquisitionCost?: number;
      fee?: number;
      gasFee?: number;
      transactionCurrency?: string;
      functionalCurrency?: string;
      valuationSource?: string;
      valuationTimestamp?: string;
      realizedGainLoss?: number;
      unrealizedGainLoss?: number;
      txHash?: string;
      importBatchId?: string;
      isInternalTransfer?: boolean;
    },
  ) {
    await this.assertEntityAccess(request, body.financeEntityId);
    return this.cryptoLedgerService.createCryptoTransaction({
      financeEntityId: body.financeEntityId,
      cryptoWalletReferenceId: body.cryptoWalletReferenceId,
      transactionType: body.transactionType,
      asset: body.asset,
      network: body.network,
      quantity: body.quantity,
      acquisitionCost: body.acquisitionCost,
      fee: body.fee,
      gasFee: body.gasFee,
      transactionCurrency: body.transactionCurrency,
      functionalCurrency: body.functionalCurrency,
      valuationSource: body.valuationSource,
      valuationTimestamp: body.valuationTimestamp,
      realizedGainLoss: body.realizedGainLoss,
      unrealizedGainLoss: body.unrealizedGainLoss,
      txHash: body.txHash,
      importBatchId: body.importBatchId,
      isInternalTransfer: body.isInternalTransfer,
    });
  }

  @Get('crypto/portfolio')
  async getCryptoPortfolio(
    @Req() request: AuthenticatedRequest,
    @Query('financeEntityId') financeEntityId?: string,
  ) {
    if (!financeEntityId) {
      return { assets: [], summary: { totalBuyQuantity: 0, totalSellQuantity: 0, totalFees: 0, realizedGainLoss: 0, unrealizedGainLoss: 0, transactionCount: 0 } };
    }
    await this.assertEntityAccess(request, financeEntityId);
    return this.cryptoLedgerService.getCryptoPortfolioSummary(financeEntityId);
  }

  @Get('crypto/valuations')
  async listCryptoValuations(
    @Req() request: AuthenticatedRequest,
    @Query('financeEntityId') financeEntityId?: string,
    @Query('assetSymbol') assetSymbol?: string,
  ) {
    if (!financeEntityId) {
      return [];
    }
    await this.assertEntityAccess(request, financeEntityId);
    return this.cryptoLedgerService.listCryptoValuations(
      financeEntityId,
      assetSymbol,
    );
  }

  @Post('crypto/valuations')
  async createCryptoValuation(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      financeEntityId: string;
      cryptoAssetId: string;
      assetSymbol: string;
      quantity: number;
      valuationPrice: number;
      valuationCurrency?: string;
      source: string;
      timestamp?: string;
    },
  ) {
    await this.assertEntityAccess(request, body.financeEntityId);
    return this.cryptoLedgerService.createCryptoValuation({
      financeEntityId: body.financeEntityId,
      cryptoAssetId: body.cryptoAssetId,
      assetSymbol: body.assetSymbol,
      quantity: body.quantity,
      valuationPrice: body.valuationPrice,
      valuationCurrency: body.valuationCurrency,
      source: body.source,
      timestamp: body.timestamp,
    });
  }

  @Get('crypto/imports/:batchId')
  async getCryptoImportBatch(
    @Param('batchId') batchId: string,
  ) {
    return this.cryptoLedgerService.getImportBatchStatus(batchId);
  }

  @Get('customer/entity')
  async customerFinanceEntity(@Req() request: AuthenticatedRequest) {
    const userOrg = await this.organizationAccess.getUserOrganization(request.user.sub);
    if (!userOrg) {
      throw new NotFoundException('User is not a member of any organization.');
    }
    const entity = await this.financeScopeService.getOrganizationFinanceEntity(
      userOrg.id,
    );
    return {
      financeEntityId: entity.id,
      organizationId: entity.organizationId,
      key: entity.key,
      name: entity.name,
      scope: entity.scope,
      functionalCurrency: entity.functionalCurrency,
      reportingCurrency: entity.reportingCurrency,
    };
  }

  // ---- Customer finance (organization-scoped) ----------------------------

  @Get('customer/income-statement')
  async customerIncomeStatement(
    @Req() request: AuthenticatedRequest,
    @Query('financeEntityId') financeEntityId: string,
    @Query('from') fromParam?: string,
    @Query('to') toParam?: string,
  ) {
    if (!financeEntityId) {
      return [];
    }
    await this.assertEntityAccess(request, financeEntityId);
    const from = fromParam ? new Date(fromParam) : new Date(0);
    const to = toParam ? new Date(toParam) : new Date();
    return this.customerFinance.getIncomeStatement(
      { userId: request.user.sub, userRole: request.user.role, financeEntityId },
      from,
      to,
    );
  }

  @Get('customer/receivables')
  async customerReceivables(
    @Req() request: AuthenticatedRequest,
    @Query('financeEntityId') financeEntityId: string,
    @Query('status') status?: string,
  ) {
    if (!financeEntityId) {
      return [];
    }
    await this.assertEntityAccess(request, financeEntityId);
    return this.customerFinance.getReceivables(
      { userId: request.user.sub, userRole: request.user.role, financeEntityId },
      status,
    );
  }

  @Get('customer/payables')
  async customerPayables(
    @Req() request: AuthenticatedRequest,
    @Query('financeEntityId') financeEntityId: string,
    @Query('status') status?: string,
  ) {
    if (!financeEntityId) {
      return [];
    }
    await this.assertEntityAccess(request, financeEntityId);
    return this.customerFinance.getPayables(
      { userId: request.user.sub, userRole: request.user.role, financeEntityId },
      status,
    );
  }

  @Get('customer/cashflow')
  async customerCashflow(
    @Req() request: AuthenticatedRequest,
    @Query('financeEntityId') financeEntityId: string,
    @Query('from') fromParam?: string,
    @Query('to') toParam?: string,
  ) {
    if (!financeEntityId) {
      return [];
    }
    await this.assertEntityAccess(request, financeEntityId);
    const from = fromParam ? new Date(fromParam) : new Date(0);
    const to = toParam ? new Date(toParam) : new Date();
    return this.customerFinance.getCashflow(
      { userId: request.user.sub, userRole: request.user.role, financeEntityId },
      from,
      to,
    );
  }

  @Get('customer/trial-balance')
  async customerTrialBalance(
    @Req() request: AuthenticatedRequest,
    @Query('financeEntityId') financeEntityId: string,
    @Query('asOfDate') asOfDateParam?: string,
  ) {
    if (!financeEntityId) {
      return [];
    }
    await this.assertEntityAccess(request, financeEntityId);
    const asOfDate = asOfDateParam ? new Date(asOfDateParam) : undefined;
    return this.customerFinance.getTrialBalance(
      { userId: request.user.sub, userRole: request.user.role, financeEntityId },
      asOfDate,
    );
  }

  // ---- Agricultural finance integration ---------------------------------

  @Get('agriculture/farm/:farmId/profitability')
  async farmProfitability(
    @Req() request: AuthenticatedRequest,
    @Param('farmId') farmId: string,
    @Query('from') fromParam?: string,
    @Query('to') toParam?: string,
    @Query('pricePerUnit') pricePerUnitParam?: string,
  ) {
    const from = fromParam ? new Date(fromParam) : undefined;
    const to = toParam ? new Date(toParam) : undefined;
    const pricePerUnit = pricePerUnitParam
      ? Number.parseFloat(pricePerUnitParam)
      : undefined;
    const farm = await this.prisma.farm.findUnique({ where: { id: farmId } });
    if (!farm) {
      throw new NotFoundException('Farm not found.');
    }
    await this.organizationAccess.requireMembership(
      farm.organizationId,
      request.user.sub,
    );
    return this.agriculturalFinance.getFarmProfitability(
      { userId: request.user.sub, organizationId: farm.organizationId },
      farmId,
      from,
      to,
      pricePerUnit,
    );
  }

  @Get('agriculture/field/:fieldId/profitability')
  async fieldProfitability(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
    @Query('from') fromParam?: string,
    @Query('to') toParam?: string,
    @Query('pricePerUnit') pricePerUnitParam?: string,
  ) {
    const from = fromParam ? new Date(fromParam) : undefined;
    const to = toParam ? new Date(toParam) : undefined;
    const pricePerUnit = pricePerUnitParam
      ? Number.parseFloat(pricePerUnitParam)
      : undefined;
    const field = await this.prisma.field.findUnique({
      where: { id: fieldId },
      include: { farm: true },
    });
    if (!field) {
      throw new NotFoundException('Field not found.');
    }
    await this.organizationAccess.requireMembership(
      field.farm.organizationId,
      request.user.sub,
    );
    return this.agriculturalFinance.getFieldProfitability(
      { userId: request.user.sub, organizationId: field.farm.organizationId },
      fieldId,
      from,
      to,
      pricePerUnit,
    );
  }

  @Get('agriculture/crop-cycle/:cropCycleId/profitability')
  async cropCycleProfitability(
    @Req() request: AuthenticatedRequest,
    @Param('cropCycleId') cropCycleId: string,
    @Query('from') fromParam?: string,
    @Query('to') toParam?: string,
    @Query('pricePerUnit') pricePerUnitParam?: string,
  ) {
    const from = fromParam ? new Date(fromParam) : undefined;
    const to = toParam ? new Date(toParam) : undefined;
    const pricePerUnit = pricePerUnitParam
      ? Number.parseFloat(pricePerUnitParam)
      : undefined;
    const cropCycle = await this.prisma.cropCycle.findUnique({
      where: { id: cropCycleId },
      include: { field: { include: { farm: true } } },
    });
    if (!cropCycle) {
      throw new NotFoundException('Crop cycle not found.');
    }
    await this.organizationAccess.requireMembership(
      cropCycle.field.farm.organizationId,
      request.user.sub,
    );
    return this.agriculturalFinance.getCropCycleProfitability(
      {
        userId: request.user.sub,
        organizationId: cropCycle.field.farm.organizationId,
      },
      cropCycleId,
      from,
      to,
      pricePerUnit,
    );
  }

  @Post('agriculture/budget-variance')
  async budgetVariance(
    @Req() request: AuthenticatedRequest,
    @Body()
    body: {
      financeEntityId: string;
      budgetedAmount: number;
      from?: string;
      to?: string;
    },
  ) {
    await this.assertEntityAccess(request, body.financeEntityId);
    const from = body.from ? new Date(body.from) : undefined;
    const to = body.to ? new Date(body.to) : undefined;
    return this.agriculturalFinance.getBudgetVariance(
      { userId: request.user.sub, organizationId: '' },
      body.financeEntityId,
      body.budgetedAmount,
      from,
      to,
    );
  }
}
