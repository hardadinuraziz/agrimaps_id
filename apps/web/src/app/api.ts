const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

function buildAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (typeof window !== 'undefined') {
    const token =
      window.localStorage.getItem('access_token') ??
      window.localStorage.getItem('admin_access_token') ??
      window.localStorage.getItem('super_admin_access_token');
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const orgId = window.localStorage.getItem('agri_org_id');
    if (orgId) {
      headers['x-organization-id'] = orgId;
    }
  }
  return headers;
}

function toQueryString(params?: Record<string, unknown>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      search.set(k, String(v));
    }
  }
  const str = search.toString();
  return str ? `?${str}` : '';
}

async function request<T = any>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/analytics${path}`, {
    credentials: 'include',
    ...opts,
    headers: { ...buildAuthHeaders(), ...opts?.headers },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const analyticsApi = {
  listRefreshJobs: (params?: { jobType?: string; status?: string; take?: number; skip?: number }) =>
    request<{ items: any[]; total: number }>(`/bi/refresh-jobs${toQueryString(params)}`),

  createRefreshJob: (body: { jobType: string; sourceModule?: string }) =>
    request('/bi/refresh-jobs', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  listMetricDefinitions: (params?: { category?: string; isActive?: boolean; take?: number; skip?: number }) =>
    request<{ items: any[]; total: number }>(`/bi/metrics${toQueryString(params)}`),

  createMetricDefinition: (body: any) =>
    request('/bi/metrics', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  computeKpi: (body: { metricDefinitionId: string; granularity?: string; periodStart?: string; periodEnd?: string }) =>
    request('/bi/compute', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  listSnapshots: (params?: { metricKey?: string; category?: string; granularity?: string; take?: number; skip?: number }) =>
    request<{ items: any[]; total: number }>(`/bi/snapshots${toQueryString(params)}`),

  createDataQualityCheck: (body: any) =>
    request('/bi/data-quality', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  listDataQualityChecks: (params?: { entityType?: string; checkType?: string; status?: string; take?: number; skip?: number }) =>
    request<{ items: any[]; total: number }>(`/bi/data-quality${toQueryString(params)}`),
};

export const executiveApi = {
  getDashboard: () => request('/executive/dashboard'),
};

export const integrationApi = {
  listIntegrations: (params?: { type?: string; status?: string; provider?: string; take?: number; skip?: number }) =>
    request<{ items: any[]; total: number }>(`/enterprise/integration${toQueryString(params)}`),

  createIntegration: (body: any) =>
    request('/enterprise/integration', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  syncIntegration: (id: string) =>
    request(`/enterprise/integration/${encodeURIComponent(id)}/sync`, {
      method: 'POST',
    }),

  deleteIntegration: (id: string) =>
    request(`/enterprise/integration/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
