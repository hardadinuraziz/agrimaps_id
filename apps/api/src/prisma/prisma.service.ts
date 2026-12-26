import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from '../../../../database/prisma/contract.d.ts';
import contractJson from '../../../../database/prisma/contract.json' with { type: 'json' };

const contract = contractFromJson<Contract>(contractJson);

export type TransactionPrisma = {
  user: any;
  organization: any;
  membership: any;
  subscription: any;
  farm: any;
  field: any;
  billingAccount: any;
  payment: any;
  invoice: any;
  billingAddress: any;
  paymentProviderCustomer: any;
  paymentProviderSubscription: any;
  webhookEvent: any;
  organizationSeat: any;
  plan: any;
  planPrice: any;
  entitlement: any;
  planEntitlement: any;
  usageCounter: any;
  cryptoWallet: any;
  cryptoPayment: any;
  cryptoConversion: any;
  currencyRate: any;
  financeEntity: any;
  bankConnection: any;
  bankAccount: any;
  bankSyncJob: any;
  bankTransaction: any;
  bankStatementImport: any;
  bankReconciliation: any;
  reconciliationMatch: any;
  chartOfAccount: any;
  journalEntry: any;
  journalLine: any;
  accountingPeriod: any;
  financialDocument: any;
  accountsReceivable: any;
  accountsPayable: any;
  expense: any;
  expenseCategory: any;
  budget: any;
  approvalWorkflow: any;
  approvalRequest: any;
  exchangeRate: any;
  cryptoAsset: any;
  cryptoWalletReference: any;
  cryptoExchangeConnection: any;
  cryptoTransaction: any;
  cryptoValuation: any;
  financeAuditEvent: any;
  financeRoleAssignment: any;
  cropCategory: any;
  cropVariety: any;
  cropCycle: any;
  soilAnalysis: any;
  satelliteImagery: any;
  inventoryItem: any;
  inventoryMovement: any;
  workOrder: any;
  traceabilityBatch: any;
  traceabilityEvent: any;
  aiPrediction: any;
  farmActivity: any;
  harvest: any;
  supplier: any;
  purchaseOrder: any;
  purchaseOrderItem: any;
  modelVersion: any;
  marketplaceListing: any;
  integration: any;
featureCatalog: any;
  addOn: any;
  featureDependency: any;

  subscriptionAddOn: any;
  subscriptionPlanChange: any;
  permission: any;
  rolePermission: any;
  administratorInvitation: any;
  administratorSession: any;
  administratorMfa: any;
  administratorAuditLog: any;
  priceApprovalRequest: any;
  priceAuditLogEntry: any;
  customer: any;
  unitOfMeasure: any;
  currency: any;
  equipment: any;
  material: any;
  dataLineage: any;
  duplicateRecord: any;
  dataQualityIssue: any;
  mdmApprovalRequest: any;
  terrainElevation: any;
  soilZone: any;
  irrigationZone: any;
  drainageZone: any;
  infrastructure: any;
  spatialChangeDetection: any;
  polygonOverlap: any;
  digitalTwinSimulation: any;
  fieldHistory: any;
  customerLifecycle: any;
  customerActivity: any;
  customerNote: any;
  customerFollowUp: any;

  supportTicket: any;
  supportTicketComment: any;
  customerOnboarding: any;
  customerHealthScore: any;
  customerDocument: any;
  customerNotification: any;
  organizationProfile: any;
  organizationDepartment: any;
  customerSegment: any;
  customerSegmentMembership: any;
  customerIntelligenceSnapshot: any;
  customerRiskAssessment: any;
  customerSuccessPlan: any;
  customerSuccessMilestone: any;
  customerSuccessTask: any;
  slaPolicy: any;
  slaCalendar: any;
  slaEvent: any;
  supportAIAnalysis: any;
  customerEngagementEvent: any;
  analyticsRefreshJob: any;
  analyticsMetricDefinition: any;
  analyticsSnapshot: any;
  analyticsDataQualityCheck: any;
};

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly db = postgres({
    contract,
    url: process.env.DATABASE_URL!,
  });

readonly user = this.db.orm.public.User as any;
readonly organization = this.db.orm.public.Organization as any;
readonly membership = this.db.orm.public.Membership as any;
readonly subscription = this.db.orm.public.Subscription as any;
readonly farm = this.db.orm.public.Farm as any;
readonly field = this.db.orm.public.Field as any;
readonly billingAccount = this.db.orm.public.BillingAccount as any;
readonly payment = this.db.orm.public.Payment as any;
readonly invoice = this.db.orm.public.Invoice as any;
readonly billingAddress = this.db.orm.public.BillingAddress as any;
readonly paymentProviderCustomer =
  this.db.orm.public.PaymentProviderCustomer as any;
readonly paymentProviderSubscription =
  this.db.orm.public.PaymentProviderSubscription as any;
readonly webhookEvent = this.db.orm.public.WebhookEvent as any;
readonly organizationSeat = this.db.orm.public.OrganizationSeat as any;
readonly plan = this.db.orm.public.Plan as any;
readonly planPrice = this.db.orm.public.PlanPrice as any;
readonly entitlement = this.db.orm.public.Entitlement as any;
readonly planEntitlement =
  this.db.orm.public.PlanEntitlement as any;
readonly usageCounter = this.db.orm.public.UsageCounter as any;
readonly cryptoWallet = this.db.orm.public.CryptoWallet as any;
readonly cryptoPayment = this.db.orm.public.CryptoPayment as any;
readonly cryptoConversion = this.db.orm.public.CryptoConversion as any;
readonly currencyRate = this.db.orm.public.CurrencyRate as any;
readonly financeEntity = this.db.orm.public.FinanceEntity as any;
readonly bankConnection = this.db.orm.public.BankConnection as any;
readonly bankAccount = this.db.orm.public.BankAccount as any;
readonly bankSyncJob = this.db.orm.public.BankSyncJob as any;
readonly bankTransaction = this.db.orm.public.BankTransaction as any;
readonly bankStatementImport = this.db.orm.public.BankStatementImport as any;
readonly bankReconciliation = this.db.orm.public.BankReconciliation as any;
readonly reconciliationMatch = this.db.orm.public.ReconciliationMatch as any;
readonly chartOfAccount = this.db.orm.public.ChartOfAccount as any;
readonly journalEntry = this.db.orm.public.JournalEntry as any;
readonly journalLine = this.db.orm.public.JournalLine as any;
readonly accountingPeriod = this.db.orm.public.AccountingPeriod as any;
readonly financialDocument = this.db.orm.public.FinancialDocument as any;
readonly accountsReceivable = this.db.orm.public.AccountsReceivable as any;
readonly accountsPayable = this.db.orm.public.AccountsPayable as any;
readonly expense = this.db.orm.public.Expense as any;
readonly expenseCategory = this.db.orm.public.ExpenseCategory as any;
readonly budget = this.db.orm.public.Budget as any;
readonly approvalWorkflow = this.db.orm.public.ApprovalWorkflow as any;
readonly approvalRequest = this.db.orm.public.ApprovalRequest as any;
readonly exchangeRate = this.db.orm.public.ExchangeRate as any;
readonly cryptoAsset = this.db.orm.public.CryptoAsset as any;
readonly cryptoWalletReference = this.db.orm.public.CryptoWalletReference as any;
readonly cryptoExchangeConnection = this.db.orm.public.CryptoExchangeConnection as any;
readonly cryptoTransaction = this.db.orm.public.CryptoTransaction as any;
readonly cryptoValuation = this.db.orm.public.CryptoValuation as any;
readonly financeAuditEvent = this.db.orm.public.FinanceAuditEvent as any;
readonly financeRoleAssignment = this.db.orm.public.FinanceRoleAssignment as any;
readonly cropCategory = this.db.orm.public.CropCategory as any;
readonly cropVariety = this.db.orm.public.CropVariety as any;
readonly cropCycle = this.db.orm.public.CropCycle as any;
readonly soilAnalysis = this.db.orm.public.SoilAnalysis as any;
readonly satelliteImagery = this.db.orm.public.SatelliteImagery as any;
readonly inventoryItem = this.db.orm.public.InventoryItem as any;
readonly inventoryMovement = this.db.orm.public.InventoryMovement as any;
readonly workOrder = this.db.orm.public.WorkOrder as any;
readonly traceabilityBatch = this.db.orm.public.TraceabilityBatch as any;
readonly traceabilityEvent = this.db.orm.public.TraceabilityEvent as any;
readonly aiPrediction = this.db.orm.public.AIPrediction as any;
readonly farmActivity = this.db.orm.public.FarmActivity as any;
readonly harvest = this.db.orm.public.Harvest as any;
readonly supplier = this.db.orm.public.Supplier as any;
readonly purchaseOrder = this.db.orm.public.PurchaseOrder as any;
readonly purchaseOrderItem = this.db.orm.public.PurchaseOrderItem as any;
readonly modelVersion = this.db.orm.public.ModelVersion as any;
  readonly marketplaceListing = this.db.orm.public.MarketplaceListing as any;
  readonly integration = this.db.orm.public.Integration as any;
  readonly featureCatalog = this.db.orm.public.FeatureCatalog as any;
  readonly addOn = this.db.orm.public.AddOn as any;
  readonly featureDependency = this.db.orm.public.FeatureDependency as any;

  readonly subscriptionAddOn = this.db.orm.public.SubscriptionAddOn as any;
  readonly subscriptionPlanChange =
    this.db.orm.public.SubscriptionPlanChange as any;
  readonly permission = this.db.orm.public.Permission as any;
  readonly rolePermission = this.db.orm.public.RolePermission as any;
  readonly administratorInvitation =
    this.db.orm.public.AdministratorInvitation as any;
  readonly administratorSession =
    this.db.orm.public.AdministratorSession as any;
  readonly administratorMfa = this.db.orm.public.AdministratorMfa as any;
  readonly administratorAuditLog =
    this.db.orm.public.AdministratorAuditLog as any;
  readonly priceApprovalRequest =
    this.db.orm.public.PriceApprovalRequest as any;
  readonly priceAuditLogEntry =
    this.db.orm.public.PriceAuditLogEntry as any;
  readonly customer = this.db.orm.public.Customer as any;
  readonly unitOfMeasure = this.db.orm.public.UnitOfMeasure as any;
  readonly currency = this.db.orm.public.Currency as any;
  readonly equipment = this.db.orm.public.Equipment as any;
  readonly material = this.db.orm.public.Material as any;
  readonly dataLineage = this.db.orm.public.DataLineage as any;
  readonly duplicateRecord = this.db.orm.public.DuplicateRecord as any;
  readonly dataQualityIssue = this.db.orm.public.DataQualityIssue as any;
  readonly mdmApprovalRequest =
    this.db.orm.public.MdmApprovalRequest as any;
  readonly terrainElevation = this.db.orm.public.TerrainElevation as any;
  readonly soilZone = this.db.orm.public.SoilZone as any;
  readonly irrigationZone = this.db.orm.public.IrrigationZone as any;
  readonly drainageZone = this.db.orm.public.DrainageZone as any;
  readonly infrastructure = this.db.orm.public.Infrastructure as any;
  readonly spatialChangeDetection =
    this.db.orm.public.SpatialChangeDetection as any;
  readonly polygonOverlap = this.db.orm.public.PolygonOverlap as any;
  readonly digitalTwinSimulation =
    this.db.orm.public.DigitalTwinSimulation as any;
  readonly fieldHistory = this.db.orm.public.FieldHistory as any;
  readonly customerLifecycle =
    (this.db.orm.public as any).CustomerLifecycle as any;
  readonly customerActivity =
    (this.db.orm.public as any).CustomerActivity as any;
  readonly customerNote =
    (this.db.orm.public as any).CustomerNote as any;
  readonly customerFollowUp =
    (this.db.orm.public as any).CustomerFollowUp as any;
  readonly supportTicket =
    (this.db.orm.public as any).SupportTicket as any;
  readonly supportTicketComment =
    (this.db.orm.public as any).SupportTicketComment as any;
  readonly customerOnboarding =
    (this.db.orm.public as any).CustomerOnboarding as any;
  readonly customerHealthScore =
    (this.db.orm.public as any).CustomerHealthScore as any;
  readonly customerDocument =
    (this.db.orm.public as any).CustomerDocument as any;
  readonly customerNotification =
    (this.db.orm.public as any).CustomerNotification as any;
  readonly organizationProfile =
    (this.db.orm.public as any).OrganizationProfile as any;
  readonly organizationDepartment =
    (this.db.orm.public as any).OrganizationDepartment as any;
  readonly customerSegment =
    (this.db.orm.public as any).CustomerSegment as any;
  readonly customerSegmentMembership =
    (this.db.orm.public as any).CustomerSegmentMembership as any;
  readonly customerIntelligenceSnapshot =
    (this.db.orm.public as any).CustomerIntelligenceSnapshot as any;
  readonly customerRiskAssessment =
    (this.db.orm.public as any).CustomerRiskAssessment as any;
  readonly customerSuccessPlan =
    (this.db.orm.public as any).CustomerSuccessPlan as any;
  readonly customerSuccessMilestone =
    (this.db.orm.public as any).CustomerSuccessMilestone as any;
  readonly customerSuccessTask =
    (this.db.orm.public as any).CustomerSuccessTask as any;
  readonly slaPolicy = (this.db.orm.public as any).SLAPolicy as any;
  readonly slaCalendar = (this.db.orm.public as any).SLACalendar as any;
  readonly slaEvent = (this.db.orm.public as any).SLAEvent as any;
  readonly supportAIAnalysis =
    (this.db.orm.public as any).SupportAIAnalysis as any;
  readonly customerEngagementEvent =
    (this.db.orm.public as any).CustomerEngagementEvent as any;
  readonly analyticsRefreshJob =
    (this.db.orm.public as any).AnalyticsRefreshJob as any;
  readonly analyticsMetricDefinition =
    (this.db.orm.public as any).AnalyticsMetricDefinition as any;
  readonly analyticsSnapshot =
    (this.db.orm.public as any).AnalyticsSnapshot as any;
  readonly analyticsDataQualityCheck =
    (this.db.orm.public as any).AnalyticsDataQualityCheck as any;

  async onModuleInit() {
    await this.db.connect({ url: process.env.DATABASE_URL! });
  }

  async onModuleDestroy() {
    if (typeof this.db.close === 'function') {
      await this.db.close();
    }
  }

  async $connect() {
    await this.db.connect({ url: process.env.DATABASE_URL! });
  }

  async $disconnect() {
    if (typeof this.db.close === 'function') {
      await this.db.close();
    }
  }

  async $transaction<T>(fn: (tx: TransactionPrisma) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      const txPrisma: TransactionPrisma = {
        user: tx.orm.public.User as any,
        organization: tx.orm.public.Organization as any,
        membership: tx.orm.public.Membership as any,
        subscription: tx.orm.public.Subscription as any,
        farm: tx.orm.public.Farm as any,
        field: tx.orm.public.Field as any,
        billingAccount: tx.orm.public.BillingAccount as any,
        payment: tx.orm.public.Payment as any,
        invoice: tx.orm.public.Invoice as any,
        billingAddress: tx.orm.public.BillingAddress as any,
        paymentProviderCustomer: tx.orm.public.PaymentProviderCustomer as any,
        paymentProviderSubscription: tx.orm.public.PaymentProviderSubscription as any,
        webhookEvent: tx.orm.public.WebhookEvent as any,
        organizationSeat: tx.orm.public.OrganizationSeat as any,
        plan: tx.orm.public.Plan as any,
        planPrice: tx.orm.public.PlanPrice as any,
      entitlement: tx.orm.public.Entitlement as any,
      planEntitlement: tx.orm.public.PlanEntitlement as any,
      usageCounter: tx.orm.public.UsageCounter as any,
      cryptoWallet: tx.orm.public.CryptoWallet as any,
      cryptoPayment: tx.orm.public.CryptoPayment as any,
      cryptoConversion: tx.orm.public.CryptoConversion as any,
      currencyRate: tx.orm.public.CurrencyRate as any,
      financeEntity: tx.orm.public.FinanceEntity as any,
      bankConnection: tx.orm.public.BankConnection as any,
      bankAccount: tx.orm.public.BankAccount as any,
      bankSyncJob: tx.orm.public.BankSyncJob as any,
      bankTransaction: tx.orm.public.BankTransaction as any,
      bankStatementImport: tx.orm.public.BankStatementImport as any,
      bankReconciliation: tx.orm.public.BankReconciliation as any,
      reconciliationMatch: tx.orm.public.ReconciliationMatch as any,
      chartOfAccount: tx.orm.public.ChartOfAccount as any,
      journalEntry: tx.orm.public.JournalEntry as any,
      journalLine: tx.orm.public.JournalLine as any,
      accountingPeriod: tx.orm.public.AccountingPeriod as any,
      financialDocument: tx.orm.public.FinancialDocument as any,
      accountsReceivable: tx.orm.public.AccountsReceivable as any,
      accountsPayable: tx.orm.public.AccountsPayable as any,
      expense: tx.orm.public.Expense as any,
      expenseCategory: tx.orm.public.ExpenseCategory as any,
      budget: tx.orm.public.Budget as any,
      approvalWorkflow: tx.orm.public.ApprovalWorkflow as any,
      approvalRequest: tx.orm.public.ApprovalRequest as any,
      exchangeRate: tx.orm.public.ExchangeRate as any,
      cryptoAsset: tx.orm.public.CryptoAsset as any,
      cryptoWalletReference: tx.orm.public.CryptoWalletReference as any,
      cryptoExchangeConnection: tx.orm.public.CryptoExchangeConnection as any,
      cryptoTransaction: tx.orm.public.CryptoTransaction as any,
      cryptoValuation: tx.orm.public.CryptoValuation as any,
      financeAuditEvent: tx.orm.public.FinanceAuditEvent as any,
      financeRoleAssignment: tx.orm.public.FinanceRoleAssignment as any,
      cropCategory: tx.orm.public.CropCategory as any,
      cropVariety: tx.orm.public.CropVariety as any,
      cropCycle: tx.orm.public.CropCycle as any,
      soilAnalysis: tx.orm.public.SoilAnalysis as any,
      satelliteImagery: tx.orm.public.SatelliteImagery as any,
      inventoryItem: tx.orm.public.InventoryItem as any,
      inventoryMovement: tx.orm.public.InventoryMovement as any,
      workOrder: tx.orm.public.WorkOrder as any,
      traceabilityBatch: tx.orm.public.TraceabilityBatch as any,
      traceabilityEvent: tx.orm.public.TraceabilityEvent as any,
      aiPrediction: tx.orm.public.AIPrediction as any,
      farmActivity: tx.orm.public.FarmActivity as any,
      harvest: tx.orm.public.Harvest as any,
      supplier: tx.orm.public.Supplier as any,
      purchaseOrder: tx.orm.public.PurchaseOrder as any,
      purchaseOrderItem: tx.orm.public.PurchaseOrderItem as any,
      modelVersion: tx.orm.public.ModelVersion as any,
      marketplaceListing: tx.orm.public.MarketplaceListing as any,
      integration: tx.orm.public.Integration as any,
      featureCatalog: tx.orm.public.FeatureCatalog as any,
      featureDependency: (tx.orm.public as any).FeatureDependency as any,
      addOn: tx.orm.public.AddOn as any,
      subscriptionAddOn: tx.orm.public.SubscriptionAddOn as any,
      subscriptionPlanChange: tx.orm.public.SubscriptionPlanChange as any,
      permission: tx.orm.public.Permission as any,
      rolePermission: tx.orm.public.RolePermission as any,
      administratorInvitation: tx.orm.public.AdministratorInvitation as any,
      administratorSession: tx.orm.public.AdministratorSession as any,
      administratorMfa: tx.orm.public.AdministratorMfa as any,
      administratorAuditLog: tx.orm.public.AdministratorAuditLog as any,
      priceApprovalRequest: tx.orm.public.PriceApprovalRequest as any,
      priceAuditLogEntry: tx.orm.public.PriceAuditLogEntry as any,
      customer: tx.orm.public.Customer as any,
      unitOfMeasure: tx.orm.public.UnitOfMeasure as any,
      currency: tx.orm.public.Currency as any,
      equipment: tx.orm.public.Equipment as any,
      material: tx.orm.public.Material as any,
      dataLineage: tx.orm.public.DataLineage as any,
      duplicateRecord: tx.orm.public.DuplicateRecord as any,
      dataQualityIssue: tx.orm.public.DataQualityIssue as any,
      mdmApprovalRequest: tx.orm.public.MdmApprovalRequest as any,
      terrainElevation: tx.orm.public.TerrainElevation as any,
      soilZone: tx.orm.public.SoilZone as any,
      irrigationZone: tx.orm.public.IrrigationZone as any,
      drainageZone: tx.orm.public.DrainageZone as any,
      infrastructure: tx.orm.public.Infrastructure as any,
      spatialChangeDetection: tx.orm.public.SpatialChangeDetection as any,
      polygonOverlap: tx.orm.public.PolygonOverlap as any,
      digitalTwinSimulation: tx.orm.public.DigitalTwinSimulation as any,
      fieldHistory: tx.orm.public.FieldHistory as any,
      customerLifecycle: (tx.orm.public as any).CustomerLifecycle as any,
      customerActivity: (tx.orm.public as any).CustomerActivity as any,
      customerNote: (tx.orm.public as any).CustomerNote as any,
      customerFollowUp: (tx.orm.public as any).CustomerFollowUp as any,
      supportTicket: (tx.orm.public as any).SupportTicket as any,
      supportTicketComment: (tx.orm.public as any).SupportTicketComment as any,
      customerOnboarding: (tx.orm.public as any).CustomerOnboarding as any,
      customerHealthScore: (tx.orm.public as any).CustomerHealthScore as any,
      customerDocument: (tx.orm.public as any).CustomerDocument as any,
      customerNotification: (tx.orm.public as any).CustomerNotification as any,
      organizationProfile: (tx.orm.public as any).OrganizationProfile as any,
      organizationDepartment: (tx.orm.public as any).OrganizationDepartment as any,
      customerSegment: (tx.orm.public as any).CustomerSegment as any,
      customerSegmentMembership: (tx.orm.public as any).CustomerSegmentMembership as any,
      customerIntelligenceSnapshot: (tx.orm.public as any).CustomerIntelligenceSnapshot as any,
      customerRiskAssessment: (tx.orm.public as any).CustomerRiskAssessment as any,
      customerSuccessPlan: (tx.orm.public as any).CustomerSuccessPlan as any,
      customerSuccessMilestone: (tx.orm.public as any).CustomerSuccessMilestone as any,
      customerSuccessTask: (tx.orm.public as any).CustomerSuccessTask as any,
      slaPolicy: (tx.orm.public as any).SLAPolicy as any,
      slaCalendar: (tx.orm.public as any).SLACalendar as any,
      slaEvent: (tx.orm.public as any).SLAEvent as any,
      supportAIAnalysis: (tx.orm.public as any).SupportAIAnalysis as any,
      customerEngagementEvent: (tx.orm.public as any).CustomerEngagementEvent as any,
      analyticsRefreshJob: (tx.orm.public as any).AnalyticsRefreshJob as any,
      analyticsMetricDefinition: (tx.orm.public as any).AnalyticsMetricDefinition as any,
      analyticsSnapshot: (tx.orm.public as any).AnalyticsSnapshot as any,
      analyticsDataQualityCheck: (tx.orm.public as any).AnalyticsDataQualityCheck as any,
      };
      return fn(txPrisma);
    });
  }
}
