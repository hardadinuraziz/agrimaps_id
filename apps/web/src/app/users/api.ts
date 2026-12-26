const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

async function request<T = any>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/users${path}`, {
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

export type User = {
  id: string;
  email: string;
  name?: string | null;
  role: string;
  createdAt: string;
  updatedAt: string;
};

export const usersApi = {
  getMe: () => request<User>('/me'),

  getUser: (id: string) => request<User>(`/${encodeURIComponent(id)}`),

  updateMe: (body: { name?: string }) =>
    request<User>('/me', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
};
