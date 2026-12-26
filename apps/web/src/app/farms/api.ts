const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

async function request<T = any>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/farms${path}`, {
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

export type Farm = {
  id: string;
  name: string;
  description?: string | null;
  address?: string | null;
  location?: string | null;
  areaHectares?: number | null;
  status: string;
  organizationId: string;
  organizationName?: string | null;
  fieldCount: number;
  updatedAt: string;
  createdAt: string;
};

export type FarmSummary = {
  userId: string;
  farmCount: number;
  fieldCount: number;
  totalAreaHectares: number;
  farms: Farm[];
};

export const farmsApi = {
  listFarms: () => request<Farm[]>('/'),

  getFarmSummary: () => request<FarmSummary>('/summary'),
};
