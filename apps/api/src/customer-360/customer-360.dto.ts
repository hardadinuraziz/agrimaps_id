import {
  IsOptional,
  IsInt,
  Min,
  Max,
} from 'class-validator';

export enum CustomerLifecycleStageDto {
  LEAD = 'LEAD',
  PROSPECT = 'PROSPECT',
  QUALIFIED = 'QUALIFIED',
  DEMO = 'DEMO',
  NEGOTIATION = 'NEGOTIATION',
  CUSTOMER = 'CUSTOMER',
  ONBOARDING = 'ONBOARDING',
  ACTIVE = 'ACTIVE',
  RENEWAL = 'RENEWAL',
  RETAINED = 'RETAINED',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
  CHURNED = 'CHURNED',
  ARCHIVED = 'ARCHIVED',
}

export class Customer360QueryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  take?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  skip?: number;

  @IsOptional()
  stage?: CustomerLifecycleStageDto;
}

export type Customer360Activity = {
  id: string;
  activityType: string;
  subject: string;
  description: string | null;
  activityDate: string;
  createdBy: string;
  createdAt: string;
};

export type Customer360Note = {
  id: string;
  title: string;
  content: string;
  isPrivate: boolean;
  createdBy: string;
  createdAt: string;
};

export type Customer360FollowUp = {
  id: string;
  followUpType: string;
  subject: string;
  dueDate: string;
  completedAt: string | null;
  status: string;
  notes: string | null;
};

export type Customer360Ticket = {
  id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  slaDueAt: string | null;
  resolvedAt: string | null;
};

export type Customer360Onboarding = {
  id: string;
  currentStep: number;
  completedSteps: string[];
  status: string;
  startedAt: string;
  completedAt: string | null;
};

export type Customer360HealthScore = {
  id: string;
  score: number;
  level: string;
  factors: Record<string, unknown>;
  lastCalculatedAt: string;
};

export type Customer360Document = {
  id: string;
  fileName: string;
  fileType: string | null;
  category: string;
  isPrivate: boolean;
  uploadedBy: string;
  createdAt: string;
};

export type Customer360Subscription = {
  id: string;
  plan: string;
  status: string;
  amount: number;
  currency: string;
};

export type Customer360Invoice = {
  id: string;
  status: string;
  amount: number;
  currency: string;
  dueDate: string | null;
};

export type Customer360Data = {
  customerLifecycle: any;
  activities: Customer360Activity[];
  notes: Customer360Note[];
  followUps: Customer360FollowUp[];
  tickets: Customer360Ticket[];
  onboarding: Customer360Onboarding | null;
  healthScore: Customer360HealthScore | null;
  documents: Customer360Document[];
  subscription: Customer360Subscription | null;
  invoices: Customer360Invoice[];
  engagementEvents: any[];
};
