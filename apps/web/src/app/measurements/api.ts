const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

async function request(path: string, opts?: RequestInit): Promise<any> {
  const res = await fetch(`${API_BASE}/measurements${path}`, {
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

export type FieldMeasurement = {
  cropType: string;
  areaSqMeters: number;
  perimeterMeters: number;
  centroid: { lat: number; lng: number };
  valid: boolean;
};

export const measurementsApi = {
  measureField: (body: {
    polygon: number[][][];
    cropType?: string;
  }) =>
    request('/field', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};
