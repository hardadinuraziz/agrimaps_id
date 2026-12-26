const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

async function request<T = any>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/customers/lifecycle${path}`, {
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

export type CustomerLifecycle = {
  id: string;
  organizationId: string;
  customerId: string | null;
  stage: string;
  classification: string | null;
  industry: string | null;
  source: string | null;
  sourceDetail: string | null;
  accountManagerId: string | null;
  estimatedValueMinor: number | null;
  currency: string;
  expectedCloseDate: string | null;
  convertedAt: string | null;
  convertedBy: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
};

export const customersApi = {
  listLifecycles: () => request<CustomerLifecycle[]>('/'),

  getLifecycle: (id: string) =>
    request<CustomerLifecycle>(`/${encodeURIComponent(id)}`),

  createLifecycle: (body: { data: Record<string, any> }) =>
    request<CustomerLifecycle>('/', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateStage: (id: string, body: { stage: string }) =>
    request<CustomerLifecycle>(`/${encodeURIComponent(id)}/stage`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  advanceStage: (id: string) =>
    request<CustomerLifecycle>(`/${encodeURIComponent(id)}/advance`, {
      method: 'PATCH',
    }),

  deleteLifecycle: (id: string) =>
    request(`/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
