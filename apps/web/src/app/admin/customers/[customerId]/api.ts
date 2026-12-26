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

export const customerDetailApi = {
  getLifecycle: (id: string) =>
    request<any>(`/${encodeURIComponent(id)}`),

  updateStage: (id: string, body: { stage: string }) =>
    request<any>(`/${encodeURIComponent(id)}/stage`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  advanceStage: (id: string) =>
    request<any>(`/${encodeURIComponent(id)}/advance`, {
      method: 'PATCH',
    }),

  deleteLifecycle: (id: string) =>
    request(`/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
