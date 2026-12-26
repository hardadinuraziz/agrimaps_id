export type AIPredictionType =
  | 'YIELD_FORECAST'
  | 'DISEASE_RISK'
  | 'WATER_REQUIREMENT'
  | 'PRICE_FORECAST'
  | 'NDVI_ANOMALY'
  | 'HARVEST_ESTIMATE'
  | 'IRRIGATION_RECOMMENDATION'
  | 'FERTILIZER_RECOMMENDATION';

export type AIPredictionStatus = 'PENDING' | 'COMPLETED' | 'ERROR';

export type DecisionPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type CreatePredictionDto = {
  fieldId?: string;
  cropCycleId?: string;
  type: AIPredictionType;
  inputData?: Record<string, unknown>;
  modelVersionId?: string;
  predictedAt?: string;
  notes?: string;
};

export type CreatePredictionResult = {
  id: string;
  organizationId: string;
  fieldId: string | null;
  cropCycleId: string | null;
  type: AIPredictionType;
  status: AIPredictionStatus;
  inputData: Record<string, unknown>;
  modelVersionId: string | null;
  predictedAt: string | null;
  notes: string | null;
  createdAt: string;
};

export type ListPredictionFilters = {
  fieldId?: string;
  cropCycleId?: string;
  type?: AIPredictionType;
  status?: AIPredictionStatus;
  modelVersionId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
};

export type PredictionListResult = {
  predictions: Array<{
    id: string;
    fieldId: string | null;
    cropCycleId: string | null;
    fieldName: string | null;
    fieldCode: string | null;
    cropCycleName: string | null;
    type: AIPredictionType;
    status: AIPredictionStatus;
    confidence: number | null;
    modelVersion: { id: string; name: string; version: string } | null;
    predictedAt: string | null;
    createdAt: string;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type GetPredictionResult = {
  id: string;
  organizationId: string;
  fieldId: string | null;
  cropCycleId: string | null;
  type: AIPredictionType;
  status: AIPredictionStatus;
  inputData: Record<string, unknown>;
  result: Record<string, unknown> | null;
  confidence: number | null;
  actualOutcome: Record<string, unknown> | null;
  evaluationScore: number | null;
  modelVersionId: string | null;
  predictedAt: string | null;
  evaluatedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type UpdatePredictionResultDto = {
  result: Record<string, unknown>;
  confidence: number;
};

export type EvaluatePredictionDto = {
  actualOutcome: Record<string, unknown>;
  evaluationScore: number;
};

export type DecisionCenterInsight = {
  id: string;
  fieldId: string;
  fieldName: string;
  type: AIPredictionType;
  title: string;
  description: string;
  priority: DecisionPriority;
  confidence: number | null;
  dataSource: string;
  modelVersion: string;
  createdAt: string;
  actionRequired: boolean;
  recommendedAction: string;
};

export type DecisionCenterSummary = {
  organizationId: string;
  generatedAt: string;
  totalInsights: number;
  urgentCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  insights: DecisionCenterInsight[];
  dataSources: string[];
  modelVersions: string[];
};

export type PredictionStats = {
  total: number;
  byType: Record<string, number>;
  byStatus: Record<string, number>;
  avgConfidence: number | null;
  avgEvaluationScore: number | null;
};

export type AIDecisionOverview = {
  organizationId: string;
  assessedAt: string;
  totalPredictions: number;
  pendingCount: number;
  completedCount: number;
  errorCount: number;
  avgConfidence: number | null;
  topTypes: Array<{ type: AIPredictionType; count: number }>;
  urgentInsights: DecisionCenterInsight[];
};
