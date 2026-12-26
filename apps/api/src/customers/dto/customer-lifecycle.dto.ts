export interface CreateCustomerLifecycleInput {
  customerId?: string;
  stage?: string;
  classification?: string;
  industry?: string;
  source?: string;
  sourceDetail?: string;
  accountManagerId?: string;
  estimatedValueMinor?: number;
  currency?: string;
  expectedCloseDate?: string;
  notes?: string;
}

export interface UpdateStageInput {
  stage: string;
}

export interface AdvanceStageInput {}

export interface CustomerLifecycleDto {
  id: string;
  organizationId: string;
  customerId: string | null;
  stage: string;
  classification: string | null;
  industry: string | null;
  source: string | null;
  sourceDetail: string | null;
  accountManagerId: string | null;
  estimatedValueMinor: number | null;
  currency: string;
  expectedCloseDate: string | null;
  convertedAt: string | null;
  convertedBy: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
}
