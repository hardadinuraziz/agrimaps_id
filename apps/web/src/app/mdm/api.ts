const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000';

async function request<T = any>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/mdm${path}`, {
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

export type MdmRecord = {
  id: string;
  [key: string]: any;
};

export type QualityIssue = {
  id: string;
  entityType: string;
  entityId: string;
  fieldName?: string | null;
  issueType: string;
  severity: string;
  description?: string | null;
  status: string;
  detectedAt: string;
};

export type DuplicateRecord = {
  id: string;
  entityType: string;
  entityId: string;
  duplicateOfId?: string | null;
  matchConfidence?: number | null;
  status: string;
  detectedAt: string;
};

export type LineageRecord = {
  id: string;
  sourceEntityType: string;
  sourceEntityId: string;
  targetEntityType: string;
  targetEntityId: string;
  relationshipType: string;
  createdAt: string;
};

export type ApprovalRequest = {
  id: string;
  requestType: string;
  entityType: string;
  entityId: string;
  status: string;
  requestedBy?: string | null;
  approvedBy?: string | null;
  requestedAt: string;
  rejectionReason?: string | null;
};

export const mdmApi = {
  listRecords: (kind: string) => request<MdmRecord[]>(`/${encodeURIComponent(kind)}`),

  getRecord: (kind: string, id: string) =>
    request<MdmRecord>(`/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`),

  createRecord: (kind: string, data: Record<string, any>) =>
    request<MdmRecord>(`/${encodeURIComponent(kind)}`, {
      method: 'POST',
      body: JSON.stringify({ data }),
    }),

  updateRecord: (kind: string, id: string, data: Record<string, any>) =>
    request<MdmRecord>(`/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ data }),
    }),

  deleteRecord: (kind: string, id: string) =>
    request(`/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getQualityIssues: () => request<QualityIssue[]>('/governance/quality-issues'),

  getDuplicates: () => request<DuplicateRecord[]>('/governance/duplicates'),

  getLineage: () => request<LineageRecord[]>('/governance/lineage'),

  createApprovalRequest: (body: {
    requestType: string;
    entityType: string;
    entityId: string;
    proposedValues?: Record<string, any>;
    currentValues?: Record<string, any>;
  }) =>
    request<ApprovalRequest>('/governance/approval-requests', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  listApprovalRequests: () => request<ApprovalRequest[]>('/governance/approval-requests'),

  decideApproval: (id: string, body: {
    status: 'APPROVED' | 'REJECTED';
    rejectionReason?: string;
  }) =>
    request<ApprovalRequest>(
      `/governance/approval-requests/${encodeURIComponent(id)}/decide`,
      { method: 'PATCH', body: JSON.stringify(body) },
    ),
};
