const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

async function request<T = any>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/support/tickets${path}`, {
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

export type SupportTicket = {
  id: string;
  organizationId: string;
  ticketNumber: string;
  customerLifecycleId: string | null;
  requesterId: string;
  assigneeId: string | null;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  slaDueAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export const supportApi = {
  listTickets: () => request<SupportTicket[]>('/'),

  getTicket: (id: string) =>
    request<SupportTicket>(`/${encodeURIComponent(id)}`),

  createTicket: (body: { data: Record<string, any> }) =>
    request<SupportTicket>('/', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateTicket: (id: string, body: { data: Record<string, any> }) =>
    request<SupportTicket>(`/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteTicket: (id: string) =>
    request(`/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  assignTicket: (id: string, assigneeId: string) =>
    request<SupportTicket>(`/${encodeURIComponent(id)}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ assigneeId }),
    }),

  resolveTicket: (id: string) =>
    request<SupportTicket>(`/${encodeURIComponent(id)}/resolve`, {
      method: 'PATCH',
    }),

  closeTicket: (id: string) =>
    request<SupportTicket>(`/${encodeURIComponent(id)}/close`, {
      method: 'PATCH',
    }),
};
