// Typed client for the Enterprise Platform Super Admin API.
// Manages its own bearer token in localStorage. The API remains the source of
// truth for authorization; this is only a UX gate.

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

const TOKEN_KEY = 'sa_access_token';
const USER_KEY = 'sa_user';

export type PlatformRole =
  | 'PLATFORM_SUPER_ADMIN'
  | 'ADMIN'
  | 'BILLING_ADMIN'
  | 'ANALYST';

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

export type Invitation = {
  id: string;
  email: string;
  role: PlatformRole;
  token: string;
  expiresAt: string;
  acceptedAt: string | null;
  organizationId: string | null;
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

export type AuditLogEntry = {
  id: string;
  actorId: string;
  actorEmail: string | null;
  actorName: string | null;
  actorRole: PlatformRole | null;
  action: string;
  entityType: string;
  entityId: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  timestamp: string;
};

export type SecurityStats = {
  superAdminCount: number;
  activeSessions: number;
  mfaEnabled: number;
  mfaTotal: number;
};

export type PriceApprovalState = {
  planPriceId: string;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';
  requestedBy: string | null;
  approvedBy: string | null;
  requestedAt: string | null;
  approvedAt: string | null;
  rejectionReason: string | null;
  effectiveDate: string | null;
  scheduledPublishAt: string | null;
  publishedAt: string | null;
  version: number;
};

export type PriceAuditEntry = {
  id: string;
  planPriceId: string;
  action: string;
  actorId: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  createdAt: string;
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

// ---- Super Admin API ----------------------------------------------------

export const superAdminApi = {
  // Bootstrap
  isBootstrapped: () => request<{ bootstrapped: boolean }>('/platform/admin/is-bootstrapped'),
  bootstrap: (body: { email: string; password: string; name?: string }) =>
    request<{ user: Administrator; message: string }>('/platform/admin/bootstrap', {
      method: 'POST',
      body,
    }),
  suspendAdministrator: (id: string, suspend: boolean) =>
    request<Administrator>(`/platform/admin/administrators/${id}/suspend`, {
      method: 'PATCH',
      body: { suspend },
    }),
  changeAdministratorRole: (id: string, role: PlatformRole) =>
    request<Administrator>(`/platform/admin/administrators/${id}/role`, {
      method: 'PATCH',
      body: { role },
    }),

  // Invitations
  createInvitation: (body: { email: string; role: string; organizationId?: string }) =>
    request<Invitation>('/platform/invitations', { method: 'POST', body }),
  listInvitations: () => request<Invitation[]>('/platform/invitations'),
  acceptInvitation: (body: { token: string; password: string; name: string }) =>
    request<Administrator>('/platform/invitations/accept', { method: 'POST', body }),
  revokeInvitation: (token: string) =>
    request<void>(`/platform/invitations/revoke/${encodeURIComponent(token)}`, {
      method: 'DELETE',
    }),

  // Sessions
  listMySessions: () => request<SessionInfo[]>('/platform/sessions/me'),
  listUserSessions: (userId: string) =>
    request<SessionInfo[]>(`/platform/sessions/${encodeURIComponent(userId)}`),
  revokeSession: (sessionId: string) =>
    request<void>(`/platform/sessions/${encodeURIComponent(sessionId)}/revoke`, {
      method: 'DELETE',
    }),
  revokeAllSessions: (userId: string) =>
    request<void>(`/platform/sessions/${encodeURIComponent(userId)}/revoke-all`, {
      method: 'DELETE',
    }),
  getLoginHistory: (userId: string) =>
    request<SessionInfo[]>(`/platform/sessions/${encodeURIComponent(userId)}/history`),

  // Permissions / Roles
  listPermissions: () => request<Array<{ id: string; key: string; name: string; description: string | null; category: string }>>('/platform/authorization/permissions'),
  createPermission: (body: { key: string; name: string; description?: string; category: string }) =>
    request('/platform/authorization/permissions', { method: 'POST', body }),
  listRolePermissions: (role: PlatformRole) =>
    request<Array<{ id: string; role: PlatformRole; permissionId: string; permission: { id: string; key: string; name: string; description: string | null; category: string } }>>(
      `/platform/authorization/roles/${encodeURIComponent(role)}/permissions`,
    ),
  assignPermissionToRole: (role: PlatformRole, body: { permissionKey: string }) =>
    request(`/platform/authorization/roles/${encodeURIComponent(role)}/permissions`, {
      method: 'POST',
      body,
    }),
  revokePermissionFromRole: (role: PlatformRole, permissionKey: string) =>
    request(
      `/platform/authorization/roles/${encodeURIComponent(role)}/permissions/${encodeURIComponent(permissionKey)}`,
      { method: 'DELETE' },
    ),
  getMyPermissions: () => request<string[]>('/platform/authorization/my-permissions'),
  seedPermissions: () => request('/platform/authorization/seed-permissions', { method: 'GET' }),

  // Audit
  listAuditLog: (params?: { actorId?: string; action?: string; entityType?: string; take?: string }) => {
    const qs = new URLSearchParams();
    if (params?.actorId) qs.set('actorId', params.actorId);
    if (params?.action) qs.set('action', params.action);
    if (params?.entityType) qs.set('entityType', params.entityType);
    if (params?.take) qs.set('take', params.take);
    return request<AuditLogEntry[]>(`/platform/audit?${qs.toString()}`);
  },
  listUserAuditLog: (userId: string, take?: string) => {
    const qs = new URLSearchParams();
    if (take) qs.set('take', take);
    return request<AuditLogEntry[]>(`/platform/audit/user/${encodeURIComponent(userId)}?${qs.toString()}`);
  },

  // Security
  getSecurityStats: () =>
    request<SecurityStats>('/platform/security/super-admin-count').then((r) =>
      request<{ count: number }>('/platform/security/active-sessions').then((s) =>
        request<{ enabled: number; total: number }>('/platform/security/mfa-status').then((m) => ({
          superAdminCount: r.superAdminCount,
          activeSessions: s.count,
          mfaEnabled: m.enabled,
          mfaTotal: m.total,
        })),
      ),
    ),

  // MFA
  setupMfa: () => request<{ secret: string; qrCodeUrl: string }>('/platform/mfa/setup', { method: 'POST' }),
  enableMfa: (body: { token: string }) =>
    request('/platform/mfa/enable', { method: 'POST', body }),
  disableMfa: () => request('/platform/mfa/disable', { method: 'POST' }),
  verifyMfa: (body: { token: string }) =>
    request<{ valid: boolean }>('/platform/mfa/verify', { method: 'POST', body }),

  // Pricing approvals
  getApprovalState: (planPriceId: string) =>
    request<PriceApprovalState>(`/admin/platform/pricing/prices/${encodeURIComponent(planPriceId)}/approval-state`),
  listPendingApprovals: () =>
    request<PriceApprovalState[]>('/admin/platform/pricing/pending-approvals'),
  listPricingAuditLog: (limit?: string) => {
    const qs = limit ? `?limit=${encodeURIComponent(limit)}` : '';
    return request<PriceAuditEntry[]>(`/admin/platform/pricing/audit-log${qs}`);
  },
};

// ---- Formatting ---------------------------------------------------------

export function formatRole(role: PlatformRole): string {
  const map: Record<PlatformRole, string> = {
    PLATFORM_SUPER_ADMIN: 'Platform Super Admin',
    ADMIN: 'Administrator',
    BILLING_ADMIN: 'Billing Administrator',
    ANALYST: 'Analyst',
  };
  return map[role];
}

export function formatStatus(status: string): string {
  return status.split('_').map((w) => w.charAt(0) + w.slice(1).toLowerCase()).join(' ');
}
