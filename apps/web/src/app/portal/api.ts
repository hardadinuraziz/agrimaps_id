const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

async function request<T = any>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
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

export const portalApi = {
  listTickets: () => request<any[]>('/support/tickets'),
  listNotifications: () => request<any[]>('/customers/notifications'),
  listDocuments: () => request<any[]>('/customers/documents'),
  getOrgProfile: () => request<any>('/organizations/profile'),
};
