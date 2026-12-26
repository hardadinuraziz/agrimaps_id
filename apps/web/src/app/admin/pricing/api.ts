// Typed client for the Phase B admin pricing API + local auth token storage.
// The web app has no global auth context, so the admin plan builder manages its
// own bearer token in localStorage and gates every call on it. The API remains
// the source of truth for authorization (RolesGuard); this is only a UX gate.

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

const TOKEN_KEY = 'agri_access_token';
const USER_KEY = 'agri_user';

export type UserRole = 'FARMER' | 'ADMIN' | 'ANALYST' | 'RETAILER';

export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
};

export type BillingInterval = 'MONTHLY' | 'YEARLY';
export type PriceStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type PriceType = 'STANDARD' | 'CUSTOM' | 'ENTERPRISE_CONTRACT';

export type PlanPrice = {
  id: string;
  planId: string;
  currency: string;
  interval: BillingInterval;
  amount: number;
  priceType: PriceType;
  status: PriceStatus;
  version: number;
  effectiveDate: string | null;
  expirationDate: string | null;
  organizationId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Plan = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  billingUnit: 'per_user' | 'per_organization';
  isActive: boolean;
  features: string[];
  limits: Record<string, number>;
  prices: PlanPrice[];
  createdAt: string;
  updatedAt: string;
};

export type FeatureCategory = 'GIS' | 'AGRICULTURE' | 'AI' | 'FINANCE' | 'ENTERPRISE';
export type MeteringType = 'NONE' | 'METERED' | 'QUOTA';
export type FeatureStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'DEPRECATED';

export type Feature = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  category: FeatureCategory;
  isAvailable: boolean;
  meteringType: MeteringType;
  publicationStatus: FeatureStatus;
};

export type AddOn = {
  id: string;
  key: string;
  name: string;
  amount: number;
  currency: string;
  billingType: 'RECURRING' | 'ONE_TIME';
  interval: BillingInterval | null;
  isActive: boolean;
};

export type AnnualDiscount = {
  currency: string;
  monthlyMinor: number;
  yearlyMinor: number;
  twelveMonthMinor: number;
  savingsMinor: number;
  discountPercent: number;
};

export type Catalog = {
  plans: Array<Omit<Plan, 'limits' | 'features'> & { prices: PlanPrice[] }>;
  features: Feature[];
  addOns: Array<AddOn & { amountDisplay: string }>;
};

// ---- Auth token storage -------------------------------------------------

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function storeAuth(token: string, user: AuthUser) {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

// ---- HTTP helpers -------------------------------------------------------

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

// ---- Auth API -----------------------------------------------------------

export async function login(email: string, password: string) {
  const result = await request<{ accessToken: string; user: AuthUser }>(
    '/auth/login',
    { method: 'POST', body: { email, password }, token: null },
  );
  storeAuth(result.accessToken, result.user);
  return result.user;
}

export async function fetchMe(): Promise<AuthUser> {
  return request<AuthUser>('/auth/me');
}

// ---- Admin pricing API --------------------------------------------------

export const pricingApi = {
  listPlans: () => request<Plan[]>('/admin/pricing/plans?includeInactive=true'),
  createPlan: (body: {
    key: string;
    name: string;
    description?: string;
    billingUnit: 'per_user' | 'per_organization';
  }) => request<Plan>('/admin/pricing/plans', { method: 'POST', body }),
  updatePlan: (id: string, body: Partial<Plan>) =>
    request<Plan>(`/admin/pricing/plans/${id}`, { method: 'PUT', body }),
  setPlanActive: (id: string, isActive: boolean) =>
    request<Plan>(`/admin/pricing/plans/${id}/active`, {
      method: 'PUT',
      body: { isActive },
    }),
  setPlanFeatures: (id: string, keys: string[]) =>
    request<Plan>(`/admin/pricing/plans/${id}/features`, {
      method: 'PUT',
      body: { keys },
    }),
  setPlanLimits: (id: string, limits: Record<string, number>) =>
    request<Plan>(`/admin/pricing/plans/${id}/limits`, {
      method: 'PUT',
      body: limits,
    }),

  listFeatures: () => request<Feature[]>('/admin/pricing/features'),
  listAddOns: () => request<AddOn[]>('/admin/pricing/add-ons?includeInactive=true'),

  listPrices: (planId: string) =>
    request<PlanPrice[]>(`/admin/pricing/plans/${planId}/prices`),
  createPrice: (body: {
    planId: string;
    currency: string;
    interval: BillingInterval;
    amountMinor: number;
    priceType?: PriceType;
    status?: PriceStatus;
    effectiveDate?: string;
    expirationDate?: string;
    organizationId?: string;
  }) => request<PlanPrice>('/admin/pricing/prices', { method: 'POST', body }),
  createAnnualPrice: (
    planId: string,
    body: {
      currency: string;
      amountMinor: number;
      effectiveDate?: string;
      expirationDate?: string;
      status?: PriceStatus;
    },
  ) =>
    request<{ price: PlanPrice; discount: AnnualDiscount | null }>(
      `/admin/pricing/plans/${planId}/annual-prices`,
      { method: 'POST', body },
    ),
  getAnnualDiscount: (planId: string, currency: string) =>
    request<AnnualDiscount | null>(
      `/admin/pricing/plans/${planId}/annual-discount?currency=${encodeURIComponent(currency)}`,
    ),
  publishPrice: (id: string) =>
    request<PlanPrice>(`/admin/pricing/prices/${id}/publish`, { method: 'POST' }),
  archivePrice: (id: string) =>
    request<PlanPrice>(`/admin/pricing/prices/${id}/archive`, { method: 'POST' }),
};

// ---- Formatting ---------------------------------------------------------

const CURRENCY_LOCALE: Record<string, string> = {
  IDR: 'id-ID',
  USD: 'en-US',
};

/** Formats a minor-unit integer as a localized currency string (no floats). */
export function formatMoney(amountMinor: number, currency: string): string {
  const locale = CURRENCY_LOCALE[currency] ?? 'id-ID';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${currency} ${(amountMinor / 100).toFixed(2)}`;
  }
}

/** Parses a major-unit user input (e.g. "99000") into integer minor units. */
export function toMinorUnits(input: string): number | null {
  const trimmed = input.trim();
  if (trimmed === '') return null;
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}