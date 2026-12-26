export type MoneyBucket = {
  amount: number;
  currency: string;
};

export type PeriodPoint = {
  period: string;
  start: string;
  end: string;
  amount: number;
  currency: string;
};

export type RevenuePerformanceDto = {
  from: string;
  to: string;
  currency?: string;
  groupBy?: 'DAY' | 'WEEK' | 'MONTH' | 'QUARTER' | 'YEAR';
};

export type RevenuePerformanceResult = {
  currency: string;
  totalRevenue: number;
  totalTax: number;
  totalAmount: number;
  invoiceCount: number;
  paidInvoiceCount: number;
  collectionRate: number;
  byPeriod: PeriodPoint[];
  bySource: Array<{ source: string; amount: number; currency: string }>;
  topCustomers: Array<{ customerName: string; customerId: string | null; amount: number; currency: string }>;
};

export type ExpensePerformanceDto = {
  from: string;
  to: string;
  currency?: string;
  groupBy?: 'DAY' | 'WEEK' | 'MONTH' | 'QUARTER' | 'YEAR';
};

export type ExpensePerformanceResult = {
  currency: string;
  totalExpenses: number;
  expenseCount: number;
  byPeriod: PeriodPoint[];
  byCategory: Array<{ category: string; code: string | null; amount: number; currency: string }>;
  topVendors: Array<{ vendor: string; amount: number; currency: string }>;
};

export type GrossMarginDto = {
  from: string;
  to: string;
  currency?: string;
};

export type GrossMarginResult = {
  currency: string;
  revenue: number;
  cogs: number;
  grossMargin: number;
  grossMarginPercent: number;
};

export type ArAgingBucket = {
  bucket: string;
  customerCount: number;
  amount: number;
  currency: string;
  overdueCount: number;
};

export type AccountsReceivableAgingDto = {
  asOf?: string;
  currency?: string;
};

export type AccountsReceivableAgingResult = {
  currency: string;
  asOf: string;
  totalOutstanding: number;
  customerCount: number;
  overdueAmount: number;
  overdueCount: number;
  buckets: ArAgingBucket[];
  details: Array<{
    id: string;
    customerName: string;
    customerId: string | null;
    amount: number;
    outstandingAmount: number;
    currency: string;
    dueDate: string | null;
    status: string;
    daysOverdue: number | null;
    agingBucket: string;
  }>;
};

export type PaymentCollectionRateDto = {
  from: string;
  to: string;
  currency?: string;
};

export type PaymentCollectionRateResult = {
  currency: string;
  totalInvoiced: number;
  totalCollected: number;
  collectionRate: number;
  invoiceCount: number;
  paidCount: number;
  unpaidCount: number;
  byPeriod: PeriodPoint[];
};

export type SubscriptionRevenueDto = {
  from: string;
  to: string;
  currency?: string;
};

export type SubscriptionRevenueResult = {
  currency: string;
  mrr: number;
  arr: number;
  activeSubscriptions: number;
  churnedSubscriptions: number;
  newSubscriptions: number;
  churnRate: number;
  byPlan: Array<{ plan: string; amount: number; count: number; currency: string }>;
  byPeriod: PeriodPoint[];
};

export type CustomerProfitabilityDto = {
  from?: string;
  to?: string;
  currency?: string;
  take?: number;
};

export type CustomerProfitabilityResult = {
  currency: string;
  period: { from: string | null; to: string | null };
  customers: Array<{
    customerId: string | null;
    customerName: string;
    revenue: number;
    expenses: number;
    profit: number;
    marginPercent: number;
    invoiceCount: number;
  }>;
};

export type MultiCurrencyReportDto = {
  from: string;
  to: string;
  reportingCurrency: string;
};

export type CurrencyBreakdown = {
  currency: string;
  revenue: number;
  expense: number;
  net: number;
  rateToReporting: number;
  revenueInReporting: number;
  expenseInReporting: number;
  netInReporting: number;
};

export type MultiCurrencyReportResult = {
  reportingCurrency: string;
  from: string;
  to: string;
  totalRevenue: number;
  totalExpense: number;
  totalNet: number;
  byCurrency: CurrencyBreakdown[];
};

export type FinancialPerformanceSummaryDto = {
  from: string;
  to: string;
  currency?: string;
};

export type FinancialPerformanceSummaryResult = {
  currency: string;
  from: string;
  to: string;
  revenue: number;
  expense: number;
  netIncome: number;
  grossMargin: number;
  grossMarginPercent: number;
  arOutstanding: number;
  apOutstanding: number;
  cashBalance: number;
  collectionRate: number;
  mrr: number;
  activeSubscriptions: number;
};
