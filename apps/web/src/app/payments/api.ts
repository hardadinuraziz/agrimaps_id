const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

async function request(path: string, opts?: RequestInit): Promise<any> {
  const res = await fetch(`${API_BASE}/payments${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...opts?.headers },
    ...opts,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const paymentsApi = {
  // ===== Payment Dashboard =====

  paymentSummary: () => request('/summary'),

  listProviders: () => request('/providers'),

  // ===== Checkout =====

  createCheckoutSession: (body: {
    plan: string;
    interval?: 'MONTHLY' | 'YEARLY';
    currency?: 'IDR' | 'USD';
    addOnKeys?: string[];
    discountCode?: string;
    taxRate?: number;
    organizationId?: string;
    areaHectares?: number;
    provider?: 'stripe' | 'midtrans' | 'xendit' | 'mock';
  }) =>
    request('/checkout', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  createPortalSession: (body: { returnUrl?: string }) =>
    request('/portal', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // ===== Billing Invoices =====

  createPeriodInvoice: (subscriptionId: string) =>
    request('/billing/period-invoice', {
      method: 'POST',
      body: JSON.stringify({ subscriptionId }),
    }),

  createProrationInvoice: (planChangeId: string) =>
    request('/billing/proration-invoice', {
      method: 'POST',
      body: JSON.stringify({ planChangeId }),
    }),

  createAddOnInvoice: (subscriptionAddOnId: string) =>
    request('/billing/add-on-invoice', {
      method: 'POST',
      body: JSON.stringify({ subscriptionAddOnId }),
    }),

  getDunningStatus: (subscriptionId: string) =>
    request(`/billing/dunning/${encodeURIComponent(subscriptionId)}`),

  evaluateDunning: (subscriptionId: string) =>
    request('/billing/evaluate-dunning', {
      method: 'POST',
      body: JSON.stringify({ subscriptionId }),
    }),

  listMyInvoices: (organizationId?: string) =>
    request(
      `/billing/my-invoices${organizationId ? `?organizationId=${encodeURIComponent(organizationId)}` : ''}`,
    ),

  // ===== Payment Ledger (Invoices / Transactions / Audit) =====

  listInvoices: (organizationId?: string, skip?: number, take?: number) =>
    request(
      `/invoices?organizationId=${organizationId ?? ''}&skip=${skip ?? 0}&take=${take ?? 50}`,
    ),

  listTransactions: (organizationId?: string, skip?: number, take?: number) =>
    request(
      `/transactions?organizationId=${organizationId ?? ''}&skip=${skip ?? 0}&take=${take ?? 50}`,
    ),

  listAuditLog: (organizationId?: string, skip?: number, take?: number) =>
    request(
      `/audit-log?organizationId=${organizationId ?? ''}&skip=${skip ?? 0}&take=${take ?? 50}`,
    ),
};
