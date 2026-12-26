import {
  IsString,
  IsOptional,
  IsEnum,
  IsInt,
  Min,
  Max,
  IsBoolean,
  IsArray,
  IsObject,
} from 'class-validator';

export enum CustomerIntelligenceTypeDto {
  CHURN_RISK = 'CHURN_RISK',
  RENEWAL_RISK = 'RENEWAL_RISK',
  ENGAGEMENT_SCORE = 'ENGAGEMENT_SCORE',
  GROWTH_OPPORTUNITY = 'GROWTH_OPPORTUNITY',
}

export enum CustomerIntelligenceLevelDto {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export class CalculateIntelligenceDto {
  @IsEnum(CustomerIntelligenceTypeDto)
  intelligenceType: CustomerIntelligenceTypeDto;

  @IsOptional()
  @IsBoolean()
  forceRecalculate?: boolean;
}

export class CustomerIntelligenceQueryDto {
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
  @IsEnum(CustomerIntelligenceTypeDto)
  intelligenceType?: CustomerIntelligenceTypeDto;

  @IsOptional()
  @IsEnum(CustomerIntelligenceLevelDto)
  level?: CustomerIntelligenceLevelDto;
}

export type CustomerIntelligenceSnapshotType = {
  id: string;
  customerLifecycleId: string;
  intelligenceType: string;
  level: string;
  score: number;
  confidence: number | null;
  factors: Record<string, unknown>;
  modelVersion: string | null;
  calculatedAt: string;
  calculatedBy: string | null;
};

export type CustomerRiskAssessmentType = {
  id: string;
  customerLifecycleId: string;
  riskType: string;
  riskLevel: string;
  riskScore: number;
  factors: Record<string, unknown>;
  recommendedActions: string[];
  assessedAt: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
};

export type ChurnRiskFactors = {
  healthScore: number | null;
  daysSinceLastActivity: number | null;
  openCriticalTickets: number;
  openHighTickets: number;
  subscriptionPastDue: boolean;
  lifecycleStage: string;
  churnRiskScore: number;
  contributingFactors: string[];
};

export type EngagementScoreFactors = {
  daysSinceLastActivity: number | null;
  recentActivityCount: number;
  onboardingCompleted: boolean;
  healthScore: number | null;
  subscriptionActive: boolean;
  engagementScore: number;
  contributingFactors: string[];
};

export type RecommendedAction = {
  action: string;
  reason: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  dueDate?: string;
};
