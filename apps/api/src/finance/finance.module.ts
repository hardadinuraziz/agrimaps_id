import { Module } from '@nestjs/common';
import { FinanceController } from './finance.controller.js';
import { PlatformFinanceController } from './platform-finance.controller.js';
import { PlatformFinanceService } from './platform-finance.service.js';
import { FinanceScopeService } from './finance-scope.service.js';
import { BankModule } from '../bank/bank.module.js';
import { GeneralLedgerModule } from './general-ledger/general-ledger.module.js';
import { ReconciliationModule } from './reconciliation/reconciliation.module.js';
import { MultiCurrencyModule } from './multi-currency/multi-currency.module.js';
import { CryptoLedgerModule } from './crypto-ledger/crypto-ledger.module.js';
import { FinanceRolesModule } from './roles/finance-roles.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { BankConnectionService } from '../bank/bank-connection.service.js';
import { BillingModule } from '../billing/billing.module.js';
import { FinanceEntitlementGuard } from './roles/finance-entitlement.guard.js';
import { CustomerFinanceService } from './customer-finance.service.js';
import { AgriculturalFinanceService } from './agricultural-finance.service.js';
import { RevenueReconciliationController } from './revenue-reconciliation.controller.js';
import { RevenueReconciliationService } from './revenue-reconciliation.service.js';
import { FinancialPerformanceModule } from './financial-performance/financial-performance.module.js';
import { RevenueForecastingModule } from './revenue-forecasting/revenue-forecasting.module.js';
import { PredictiveAnalyticsModule } from './predictive-analytics/predictive-analytics.module.js';
import { AIDecisionSupportModule } from './ai-decision-support/ai-decision-support.module.js';

@Module({
  imports: [
    PrismaModule,
    OrganizationsModule,
    BankModule.registerProviders([]),
    GeneralLedgerModule,
    ReconciliationModule,
    MultiCurrencyModule,
    CryptoLedgerModule,
    FinanceRolesModule,
    BillingModule,
    FinancialPerformanceModule,
    RevenueForecastingModule,
    PredictiveAnalyticsModule,
    AIDecisionSupportModule,
  ],
  controllers: [FinanceController, PlatformFinanceController, RevenueReconciliationController],
  providers: [
    BankConnectionService,
    FinanceEntitlementGuard,
    FinanceScopeService,
    PlatformFinanceService,
    CustomerFinanceService,
    AgriculturalFinanceService,
    RevenueReconciliationService,
  ],
  exports: [
    BankConnectionService,
    FinanceEntitlementGuard,
    FinanceScopeService,
    CustomerFinanceService,
    AgriculturalFinanceService,
    RevenueReconciliationService,
    FinancialPerformanceModule,
    RevenueForecastingModule,
    PredictiveAnalyticsModule,
    AIDecisionSupportModule,
  ],
})
export class FinanceModule {}