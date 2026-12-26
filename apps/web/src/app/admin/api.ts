// Typed client for the Enterprise Platform Admin API.
// Subset of Super Admin API for ADMIN role users.

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

const TOKEN_KEY = 'admin_access_token';
const USER_KEY = 'admin_user';

export type PlatformRole = 'ADMIN' | 'BILLING_ADMIN' | 'ANALYST';

export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
  role: PlatformRole;
};

export type Administrator = {
  id: string;
  email: string;
  name: string | null;
  role: PlatformRole;
  createdAt: string;
};

export type SessionInfo = {
  id: string;
  userId: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  lastActivityAt: string | null;
  revokedAt: string | null;
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function clearAuth() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export function storeAuth(token: string, user: AuthUser) {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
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
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const payload = (await response.json()) as { message?: string | string[] };
      if (Array.isArray(payload.message)) message = payload.message.join(', ');
      else if (payload.message) message = payload.message;
    } catch {
      // ignore
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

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

export const adminApi = {
  listMySessions: () => request<SessionInfo[]>('/platform/sessions/me'),
  revokeSession: (sessionId: string) =>
    request<void>(`/platform/sessions/${encodeURIComponent(sessionId)}/revoke`, {
      method: 'DELETE',
    }),
  getSecurityStats: () =>
    request<{ count: number }>('/platform/security/active-sessions').then((s) =>
      request<{ enabled: number; total: number }>('/platform/security/mfa-status').then((m) => ({
        activeSessions: s.count,
        mfaEnabled: m.enabled,
        mfaTotal: m.total,
      })),
    ),
  getApprovalState: (planPriceId: string) =>
    request<{ planPriceId: string; status: string }>(
      `/admin/platform/pricing/prices/${encodeURIComponent(planPriceId)}/approval-state`,
    ),
  listPendingApprovals: () =>
    request<Array<{ planPriceId: string; status: string; requestedBy: string | null }>>(
      '/admin/platform/pricing/pending-approvals',
    ),
  submitForApproval: (id: string) =>
    request(`/admin/platform/pricing/prices/${encodeURIComponent(id)}/submit`, {
      method: 'POST',
    }),
};

export function formatRole(role: string): string {
  const map: Record<string, string> = {
    ADMIN: 'Administrator',
    BILLING_ADMIN: 'Billing Administrator',
    ANALYST: 'Analyst',
  };
  return map[role] ?? role;
}
