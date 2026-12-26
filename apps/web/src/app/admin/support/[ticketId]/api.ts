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

export const ticketDetailApi = {
  getTicket: (id: string) =>
    request<any>(`/${encodeURIComponent(id)}`),

  updateTicket: (id: string, body: { data: Record<string, any> }) =>
    request<any>(`/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteTicket: (id: string) =>
    request(`/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  assignTicket: (id: string, assigneeId: string) =>
    request<any>(`/${encodeURIComponent(id)}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ assigneeId }),
    }),

  resolveTicket: (id: string) =>
    request<any>(`/${encodeURIComponent(id)}/resolve`, {
      method: 'PATCH',
    }),

  closeTicket: (id: string) =>
    request<any>(`/${encodeURIComponent(id)}/close`, {
      method: 'PATCH',
    }),
};
