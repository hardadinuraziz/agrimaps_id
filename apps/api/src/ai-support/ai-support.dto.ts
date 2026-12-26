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

export enum SupportAIAnalysisTypeDto {
  CLASSIFICATION = 'classification',
  SUMMARIZATION = 'summarization',
  PRIORITY = 'priority',
  RESPONSE_DRAFT = 'response_draft',
  SENTIMENT = 'sentiment',
}

export enum SupportAIAnalysisStatusDto {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
  FALLBACK = 'FALLBACK',
}

export enum TicketCategorySuggestionDto {
  TECHNICAL = 'TECHNICAL',
  BILLING = 'BILLING',
  ACCESS = 'ACCESS',
  FEATURE_REQUEST = 'FEATURE_REQUEST',
  BUG_REPORT = 'BUG_REPORT',
  GENERAL = 'GENERAL',
}

export enum TicketPrioritySuggestionDto {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum SentimentSignalDto {
  POSITIVE = 'POSITIVE',
  NEUTRAL = 'NEUTRAL',
  NEGATIVE = 'NEGATIVE',
  URGENT = 'URGENT',
}

export class AnalyzeTicketDto {
  @IsString()
  ticketId: string;

  @IsArray()
  @IsEnum(SupportAIAnalysisTypeDto, { each: true })
  analysisTypes: SupportAIAnalysisTypeDto[];

  @IsOptional()
  @IsBoolean()
  forceRefresh?: boolean;
}

export class AIAnalysisResultDto {
  @IsString()
  analysisType: string;

  @IsEnum(SupportAIAnalysisStatusDto)
  status: SupportAIAnalysisStatusDto;

  @IsObject()
  result: Record<string, any>;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  confidence?: number;

  @IsOptional()
  @IsString()
  modelVersion?: string;

  @IsOptional()
  @IsString()
  errorMessage?: string;
}

export type TicketClassificationResult = {
  suggestedCategory: TicketCategorySuggestionDto;
  confidence: number;
  reasoning: string[];
};

export type TicketPriorityResult = {
  suggestedPriority: TicketPrioritySuggestionDto;
  confidence: number;
  reasoning: string[];
};

export type TicketSummarizationResult = {
  summary: string;
  keyPoints: string[];
  confidence: number;
};

export type ResponseDraftResult = {
  draft: string;
  suggestedReply: string;
  confidence: number;
  warning: string;
};

export type SentimentResult = {
  sentiment: SentimentSignalDto;
  urgency: 'LOW' | 'MEDIUM' | 'HIGH';
  confidence: number;
  indicators: string[];
};

export type AIAnalysisType = {
  id: string;
  ticketId: string;
  analysisType: string;
  status: string;
  result: Record<string, unknown>;
  modelVersion: string | null;
  confidence: number | null;
  createdAt: string;
};

export type AnalyzeTicketResponse = {
  ticketId: string;
  results: AIAnalysisType[];
};
