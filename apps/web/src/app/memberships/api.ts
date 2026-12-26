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

export type Membership = {
  id: string;
  organizationId: string;
  userId: string;
  role: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    email: string;
    name?: string | null;
  };
};

export const membershipsApi = {
  listMemberships: (organizationId: string) =>
    request<Membership[]>(`/${encodeURIComponent(organizationId)}/memberships`),

  createMembership: (organizationId: string, body: {
    userId: string;
    role?: 'ADMIN' | 'MEMBER' | 'VIEWER';
  }) =>
    request<Membership>(`/${encodeURIComponent(organizationId)}/memberships`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateMembershipRole: (organizationId: string, userId: string, body: {
    role: 'ADMIN' | 'MEMBER' | 'VIEWER';
  }) =>
    request<Membership>(
      `/${encodeURIComponent(organizationId)}/memberships/${encodeURIComponent(userId)}`,
      { method: 'PATCH', body: JSON.stringify(body) },
    ),

  removeMembership: (organizationId: string, userId: string) =>
    request(
      `/${encodeURIComponent(organizationId)}/memberships/${encodeURIComponent(userId)}`,
      { method: 'DELETE' },
    ),
};
