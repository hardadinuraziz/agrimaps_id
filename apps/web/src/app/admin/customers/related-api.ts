const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

async function request<T = any>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/customers${path}`, {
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

export type CustomerActivity = {
  id: string;
  organizationId: string;
  customerLifecycleId: string;
  activityType: string;
  subject: string;
  description: string | null;
  activityDate: string;
  createdBy: string;
  createdAt: string;
};

export type CustomerNote = {
  id: string;
  organizationId: string;
  customerLifecycleId: string;
  title: string;
  content: string;
  isPrivate: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type CustomerFollowUp = {
  id: string;
  organizationId: string;
  customerLifecycleId: string;
  followUpType: string;
  subject: string;
  dueDate: string;
  completedAt: string | null;
  completedBy: string | null;
  status: string;
  notes: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export const activitiesApi = {
  list: (customerLifecycleId: string) =>
    request<CustomerActivity[]>(`/${encodeURIComponent(customerLifecycleId)}/activities`),

  create: (customerLifecycleId: string, body: { data: Record<string, any> }) =>
    request<CustomerActivity>(`/${encodeURIComponent(customerLifecycleId)}/activities`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  update: (customerLifecycleId: string, id: string, body: { data: Record<string, any> }) =>
    request<CustomerActivity>(`/${encodeURIComponent(customerLifecycleId)}/activities/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  remove: (customerLifecycleId: string, id: string) =>
    request(`/${encodeURIComponent(customerLifecycleId)}/activities/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const notesApi = {
  list: (customerLifecycleId: string) =>
    request<CustomerNote[]>(`/${encodeURIComponent(customerLifecycleId)}/notes`),

  create: (customerLifecycleId: string, body: { data: Record<string, any> }) =>
    request<CustomerNote>(`/${encodeURIComponent(customerLifecycleId)}/notes`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  update: (customerLifecycleId: string, id: string, body: { data: Record<string, any> }) =>
    request<CustomerNote>(`/${encodeURIComponent(customerLifecycleId)}/notes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  remove: (customerLifecycleId: string, id: string) =>
    request(`/${encodeURIComponent(customerLifecycleId)}/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const followUpsApi = {
  list: (customerLifecycleId: string) =>
    request<CustomerFollowUp[]>(`/${encodeURIComponent(customerLifecycleId)}/follow-ups`),

  create: (customerLifecycleId: string, body: { data: Record<string, any> }) =>
    request<CustomerFollowUp>(`/${encodeURIComponent(customerLifecycleId)}/follow-ups`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  update: (customerLifecycleId: string, id: string, body: { data: Record<string, any> }) =>
    request<CustomerFollowUp>(`/${encodeURIComponent(customerLifecycleId)}/follow-ups/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  remove: (customerLifecycleId: string, id: string) =>
    request(`/${encodeURIComponent(customerLifecycleId)}/follow-ups/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
