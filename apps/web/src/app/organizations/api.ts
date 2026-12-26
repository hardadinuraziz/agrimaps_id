const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

async function request<T = any>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/organizations${path}`, {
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

export type Organization = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  members?: Array<{
    id: string;
    userId: string;
    role: string;
  }>;
  subscription?: {
    plan: string;
    status: string;
    amount: number;
    currency: string;
    currentPeriodEnd: string;
  } | null;
};

export const organizationsApi = {
  listOrganizations: () => request<Organization[]>('/'),

  getOrganization: (id: string) =>
    request<Organization>(`/${encodeURIComponent(id)}`),

  createOrganization: (body: {
    name: string;
    slug?: string;
    description?: string;
  }) =>
    request<Organization>('/', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateOrganization: (id: string, body: {
    name?: string;
    slug?: string;
    description?: string;
  }) =>
    request<Organization>(`/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteOrganization: (id: string) =>
    request(`/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
