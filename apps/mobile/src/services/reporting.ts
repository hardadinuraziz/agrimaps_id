import { apiClient } from './api';

export type ReportType =
  | 'yield_analysis'
  | 'cost_analysis'
  | 'farm_performance'
  | 'satellite_summary'
  | 'harvest_summary';

export type ReportParameters = {
  fieldId?: string;
  farmId?: string;
  startDate?: string;
  endDate?: string;
  cropCycleId?: string;
};

export type ReportConfig = {
  organizationId: string;
  type: ReportType;
  parameters?: ReportParameters;
};

export type ReportResult = {
  reportId: string;
  type: string;
  generatedAt: string;
  data: any;
  summary: any;
};

export type ReportTypesResponse = {
  reportTypes: ReportType[];
  message: string;
};

export async function listReportTypes(
  organizationId: string,
): Promise<ReportTypesResponse> {
  const res = await apiClient.get<ReportTypesResponse>(
    `/agriculture/reports/types?organizationId=${encodeURIComponent(organizationId)}`,
  );
  return res;
}

export async function generateReport(
  config: ReportConfig,
): Promise<ReportResult> {
  const res = await apiClient.post<ReportResult>('/agriculture/reports/generate', {
    organizationId: config.organizationId,
    type: config.type,
    parameters: config.parameters,
  });
  return res;
}

export async function getOrgIdFromStorage(): Promise<string | null> {
  const { getOrgId } = await import('./syncEngine');
  return getOrgId();
}
