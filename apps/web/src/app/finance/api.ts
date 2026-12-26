// Typed client for Phase E customer + agricultural finance API.
// Uses credentials: 'include' (session cookie) like the rest of the finance
// pages in this app; falls back to localStorage bearer token when available.

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

const TOKEN_KEY = 'agri_access_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<T> {
  const token = options.token !== undefined ? options.token : getToken();
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? 'GET',
    headers,
    credentials: 'include',
    ...(options.body !== undefined
      ? { body: JSON.stringify(options.body) }
      : {}),
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const payload = (await response.json()) as { message?: string | string[] };
      if (Array.isArray(payload.message)) message = payload.message.join(', ');
      else if (payload.message) message = payload.message;
    } catch {
      // ignore body parse errors
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

// ---- Types ---------------------------------------------------------------

export type FinanceEntity = {
  financeEntityId: string;
  organizationId: string;
  key: string;
  name: string;
  scope: string;
  functionalCurrency: string;
  reportingCurrency: string;
};

export type AccountRow = {
  code: string;
  name: string;
  type: string;
  debit: number;
  credit: number;
};

export type IncomeStatement = {
  scope: string;
  financeEntityId: string;
  currency: string;
  from: string | null;
  to: string | null;
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
  revenueAccounts: Array<{ code: string; name: string; amount: number }>;
  expenseAccounts: Array<{ code: string; name: string; amount: number }>;
};

export type Receivable = {
  id: string;
  financeEntityId: string;
  customerName: string | null;
  amount: number;
  dueDate: string | null;
  status: string;
};

export type Payable = {
  id: string;
  financeEntityId: string;
  vendorName: string | null;
  amount: number;
  dueDate: string | null;
  status: string;
};

export type Cashflow = {
  scope: string;
  financeEntityId: string;
  currency: string;
  from: string;
  to: string;
  inflow: number;
  outflow: number;
  net: number;
  transactionCount: number;
};

export type TrialBalance = {
  asOf: string;
  currency: string;
  accounts: AccountRow[];
  totalDebit: number;
  totalCredit: number;
  balanced: boolean;
};

export type AgProfitability = {
  scope: 'FARM' | 'FIELD' | 'CROP_CYCLE';
  id: string;
  name: string;
  organizationId: string;
  currency: string;
  from: string | null;
  to: string | null;
  totalCost: number;
  costBreakdown: {
    totalCost: number;
    costPerHectare: number | null;
    costPerKg: number | null;
    costPerCropCycle: number | null;
  };
  harvestQuantity: number | null;
  revenue: number | null;
  grossMargin: number | null;
  netMargin: number | null;
  breakEvenYieldKg: number | null;
  note: string;
};

export type BudgetVariance = {
  financeEntityId: string;
  currency: string;
  from: string | null;
  to: string | null;
  budgetedAmount: number;
  actualCost: number;
  variance: number;
  variancePercent: number | null;
  overBudget: boolean;
};

// ---- Bank API -------------------------------------------------------------

export type BankConnection = {
  id: string;
  provider: string;
  connectionStatus: string;
  lastSyncAt: string | null;
  lastSyncStatus: string | null;
  lastSyncError: string | null;
  consentExpiresAt: string | null;
  tokenExpiresAt: string | null;
  isReadOnly: boolean;
  bankAccounts: Array<{
    id: string;
    externalAccountId: string | null;
    accountNumber: string | null;
    accountName: string | null;
    currency: string;
    balance: number;
    balanceAsOf: string | null;
    isActive: boolean;
  }>;
  recentSyncs: Array<{
    id: string;
    status: string;
    transactionsSynced: number;
    errorMessage: string | null;
    createdAt: string;
  }>;
};

export type BankReconciliation = {
  id: string;
  bankAccountId: string;
  statementPeriodStart: string;
  statementPeriodEnd: string;
  statementEndingBalance: number;
  bookBalance: number;
  difference: number;
  status: string;
  startedAt: string;
  completedAt: string | null;
};

export const bankApi = {
  listConnections: () => request<BankConnection[]>('/finance/bank-connections'),
  connectBank: (body: { provider: string; redirectUrl: string; financeEntityId?: string }) =>
    request<{ connectionId: string; consentUrl: string; externalConsentId: string; expiresAt: string }>(
      '/finance/bank-connections/connect',
      { method: 'POST', body },
    ),
  revokeBankConnection: (connectionId: string) =>
    request<{ connectionId: string; status: string }>(
      `/finance/bank-connections/${encodeURIComponent(connectionId)}/revoke`,
      { method: 'POST' },
    ),
  listReconciliations: () => request<BankReconciliation[]>('/finance/reconciliations'),
};

// ---- Customer finance API -----------------------------------------------

export const customerFinanceApi = {
  getEntity: () => request<FinanceEntity>('/finance/customer/entity'),
  incomeStatement: (financeEntityId: string, from?: string, to?: string) => {
    const qs = new URLSearchParams();
    qs.set('financeEntityId', financeEntityId);
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return request<IncomeStatement>(`/finance/customer/income-statement?${qs}`);
  },
  receivables: (financeEntityId: string, status?: string) => {
    const qs = new URLSearchParams();
    qs.set('financeEntityId', financeEntityId);
    if (status) qs.set('status', status);
    return request<Receivable[]>(`/finance/customer/receivables?${qs}`);
  },
  payables: (financeEntityId: string, status?: string) => {
    const qs = new URLSearchParams();
    qs.set('financeEntityId', financeEntityId);
    if (status) qs.set('status', status);
    return request<Payable[]>(`/finance/customer/payables?${qs}`);
  },
  cashflow: (financeEntityId: string, from?: string, to?: string) => {
    const qs = new URLSearchParams();
    qs.set('financeEntityId', financeEntityId);
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return request<Cashflow>(`/finance/customer/cashflow?${qs}`);
  },
  trialBalance: (financeEntityId: string, asOfDate?: string) => {
    const qs = new URLSearchParams();
    qs.set('financeEntityId', financeEntityId);
    if (asOfDate) qs.set('asOfDate', asOfDate);
    return request<TrialBalance>(`/finance/customer/trial-balance?${qs}`);
  },
};

// ---- Agricultural finance API -------------------------------------------

export const agriculturalFinanceApi = {
  farmProfitability: (
    farmId: string,
    from?: string,
    to?: string,
    pricePerUnit?: number,
  ) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    if (pricePerUnit !== undefined) qs.set('pricePerUnit', String(pricePerUnit));
    return request<AgProfitability>(
      `/finance/agriculture/farm/${farmId}/profitability?${qs}`,
    );
  },
  fieldProfitability: (
    fieldId: string,
    from?: string,
    to?: string,
    pricePerUnit?: number,
  ) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    if (pricePerUnit !== undefined) qs.set('pricePerUnit', String(pricePerUnit));
    return request<AgProfitability>(
      `/finance/agriculture/field/${fieldId}/profitability?${qs}`,
    );
  },
  cropCycleProfitability: (
    cropCycleId: string,
    from?: string,
    to?: string,
    pricePerUnit?: number,
  ) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    if (pricePerUnit !== undefined) qs.set('pricePerUnit', String(pricePerUnit));
    return request<AgProfitability>(
      `/finance/agriculture/crop-cycle/${cropCycleId}/profitability?${qs}`,
    );
  },
  budgetVariance: (
    financeEntityId: string,
    budgetedAmount: number,
    from?: string,
    to?: string,
  ) => {
    return request<BudgetVariance>('/finance/agriculture/budget-variance', {
      method: 'POST',
      body: { financeEntityId, budgetedAmount, from, to },
    });
  },
};

// ---- Formatting ----------------------------------------------------------

const CURRENCY_LOCALE: Record<string, string> = {
  IDR: 'id-ID',
  USD: 'en-US',
};

export function formatMoney(amount: number, currency: string): string {
  const locale = CURRENCY_LOCALE[currency] ?? 'id-ID';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('id-ID');
  } catch {
    return iso;
  }
}
