const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

async function request<T = any>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/digital-twin${path}`, {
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

export type TerrainElevation = {
  id: string;
  fieldId?: string | null;
  longitude: number;
  latitude: number;
  elevationM: number;
  source: string;
  capturedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SoilZone = {
  id: string;
  fieldId: string;
  zoneCode?: string | null;
  soilType?: string | null;
  phLevel?: number | null;
  organicMatter?: number | null;
  boundaryGeoJson?: string | null;
  areaHectares?: number | null;
  createdAt: string;
  updatedAt: string;
  field?: { id: string; name: string; fieldCode?: string | null };
};

export type IrrigationZone = {
  id: string;
  fieldId: string;
  zoneCode?: string | null;
  irrigationType?: string | null;
  waterSource?: string | null;
  boundaryGeoJson?: string | null;
  areaHectares?: number | null;
  flowRateLps?: number | null;
  createdAt: string;
  updatedAt: string;
  field?: { id: string; name: string; fieldCode?: string | null };
};

export type DrainageZone = {
  id: string;
  fieldId: string;
  zoneCode?: string | null;
  drainageType?: string | null;
  boundaryGeoJson?: string | null;
  areaHectares?: number | null;
  slopePercent?: number | null;
  createdAt: string;
  updatedAt: string;
  field?: { id: string; name: string; fieldCode?: string | null };
};

export type Infrastructure = {
  id: string;
  fieldId?: string | null;
  farmId?: string | null;
  elementType: string;
  name: string;
  description?: string | null;
  boundaryGeoJson?: string | null;
  centroidGeoJson?: string | null;
  createdAt: string;
  updatedAt: string;
  field?: { id: string; name: string; fieldCode?: string | null };
  farm?: { id: string; name: string };
};

export type ChangeDetection = {
  id: string;
  fieldId: string;
  changeType: string;
  detectionDate: string;
  beforeImageUrl?: string | null;
  afterImageUrl?: string | null;
  changeAreaHectares?: number | null;
  confidence?: number | null;
  description?: string | null;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  field?: { id: string; name: string; fieldCode?: string | null };
};

export type PolygonOverlap = {
  id: string;
  fieldIdA: string;
  fieldIdB: string;
  overlapAreaHectares: number;
  overlapPercent?: number | null;
  severity: string;
  status: string;
  detectedAt: string;
  resolvedAt?: string | null;
  resolvedBy?: string | null;
  fieldA?: { id: string; name: string; fieldCode?: string | null };
  fieldB?: { id: string; name: string; fieldCode?: string | null };
};

export type Simulation = {
  id: string;
  fieldId?: string | null;
  farmId?: string | null;
  simulationType: string;
  status: string;
  inputParameters?: Record<string, any>;
  results?: Record<string, any>;
  assumptions?: Record<string, any>;
  coordinateSystem: string;
  accuracyNotes?: string | null;
  executedAt?: string | null;
  approvedAt?: string | null;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
  field?: { id: string; name: string; fieldCode?: string | null };
  farm?: { id: string; name: string };
};

export type FieldHistory = {
  id: string;
  fieldId: string;
  changeType: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  changedAt: string;
  field?: { id: string; name: string; fieldCode?: string | null };
};

export const digitalTwinApi = {
  // Terrain
  listTerrainElevation: (fieldId?: string) =>
    request<TerrainElevation[]>(`/terrain-elevation${fieldId ? '?fieldId=' + encodeURIComponent(fieldId) : ''}`),
  createTerrainElevation: (body: any) =>
    request<TerrainElevation>('/terrain-elevation', { method: 'POST', body: JSON.stringify(body) }),

  // Soil Zones
  listSoilZones: (fieldId?: string) =>
    request<SoilZone[]>(`/soil-zones${fieldId ? '?fieldId=' + encodeURIComponent(fieldId) : ''}`),
  getSoilZone: (id: string) => request<SoilZone>(`/soil-zones/${encodeURIComponent(id)}`),
  createSoilZone: (body: any) =>
    request<SoilZone>('/soil-zones', { method: 'POST', body: JSON.stringify(body) }),
  updateSoilZone: (id: string, body: any) =>
    request<SoilZone>(`/soil-zones/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteSoilZone: (id: string) =>
    request(`/soil-zones/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Irrigation Zones
  listIrrigationZones: (fieldId?: string) =>
    request<IrrigationZone[]>(`/irrigation-zones${fieldId ? '?fieldId=' + encodeURIComponent(fieldId) : ''}`),
  createIrrigationZone: (body: any) =>
    request<IrrigationZone>('/irrigation-zones', { method: 'POST', body: JSON.stringify(body) }),

  // Drainage Zones
  listDrainageZones: (fieldId?: string) =>
    request<DrainageZone[]>(`/drainage-zones${fieldId ? '?fieldId=' + encodeURIComponent(fieldId) : ''}`),
  createDrainageZone: (body: any) =>
    request<DrainageZone>('/drainage-zones', { method: 'POST', body: JSON.stringify(body) }),

  // Infrastructure
  listInfrastructure: (fieldId?: string, farmId?: string) => {
    const params = new URLSearchParams();
    if (fieldId) params.set('fieldId', fieldId);
    if (farmId) params.set('farmId', farmId);
    const qs = params.toString() ? '?' + params.toString() : '';
    return request<Infrastructure[]>(`/infrastructure${qs}`);
  },
  createInfrastructure: (body: any) =>
    request<Infrastructure>('/infrastructure', { method: 'POST', body: JSON.stringify(body) }),

  // Change Detection
  listChangeDetection: (fieldId?: string) =>
    request<ChangeDetection[]>(`/change-detection${fieldId ? '?fieldId=' + encodeURIComponent(fieldId) : ''}`),
  createChangeDetection: (body: any) =>
    request<ChangeDetection>('/change-detection', { method: 'POST', body: JSON.stringify(body) }),

  // Overlap Detection
  detectOverlaps: (fieldId?: string) =>
    request<PolygonOverlap[]>(`/overlap-detect${fieldId ? '?fieldId=' + encodeURIComponent(fieldId) : ''}`, { method: 'POST' }),
  listOverlaps: () => request<PolygonOverlap[]>('/overlaps'),
  resolveOverlap: (id: string) =>
    request<PolygonOverlap>(`/overlaps/${encodeURIComponent(id)}/resolve`, { method: 'PATCH' }),

  // Simulations
  listSimulations: () => request<Simulation[]>('/simulations'),
  getSimulation: (id: string) => request<Simulation>(`/simulations/${encodeURIComponent(id)}`),
  createSimulation: (body: any) =>
    request<Simulation>('/simulations', { method: 'POST', body: JSON.stringify(body) }),
  approveSimulation: (id: string) =>
    request<Simulation>(`/simulations/${encodeURIComponent(id)}/approve`, { method: 'PATCH' }),
  rejectSimulation: (id: string, body: { rejectionReason?: string }) =>
    request<Simulation>(`/simulations/${encodeURIComponent(id)}/reject`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  // Field History
  listFieldHistory: (fieldId?: string) =>
    request<FieldHistory[]>(`/field-history${fieldId ? '?fieldId=' + encodeURIComponent(fieldId) : ''}`),
  recordFieldHistory: (body: any) =>
    request<FieldHistory>('/field-history', { method: 'POST', body: JSON.stringify(body) }),
};
