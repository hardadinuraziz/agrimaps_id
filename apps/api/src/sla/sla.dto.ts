import {
  IsString,
  IsOptional,
  IsEnum,
  IsInt,
  Min,
  Max,
  IsBoolean,
  IsDateString,
  IsArray,
  IsObject,
} from 'class-validator';

export enum SupportTicketCategoryDto {
  TECHNICAL = 'TECHNICAL',
  BILLING = 'BILLING',
  ACCESS = 'ACCESS',
  FEATURE_REQUEST = 'FEATURE_REQUEST',
  BUG_REPORT = 'BUG_REPORT',
  GENERAL = 'GENERAL',
}

export enum SupportTicketPriorityDto {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum SLAPolicyStatusDto {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  ARCHIVED = 'ARCHIVED',
}

export enum SLAEventTypeDto {
  RESPONSE_DUE = 'RESPONSE_DUE',
  RESOLUTION_DUE = 'RESOLUTION_DUE',
  BREACH_WARNING = 'BREACH_WARNING',
  BREACH = 'BREACH',
  ESCALATED = 'ESCALATED',
  RESOLVED_WITHIN_SLA = 'RESOLVED_WITHIN_SLA',
  RESOLVED_BEYOND_SLA = 'RESOLVED_BEYOND_SLA',
}

export class CreateSLAPolicyDto {
  @IsString()
  name: string;

  @IsEnum(SupportTicketCategoryDto)
  category: SupportTicketCategoryDto;

  @IsEnum(SupportTicketPriorityDto)
  priority: SupportTicketPriorityDto;

  @IsInt()
  @Min(1)
  responseTimeMinutes: number;

  @IsInt()
  @Min(1)
  resolutionTimeMinutes: number;

  @IsOptional()
  @IsBoolean()
  businessHoursOnly?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateSLAPolicyDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(SupportTicketCategoryDto)
  category?: SupportTicketCategoryDto;

  @IsOptional()
  @IsEnum(SupportTicketPriorityDto)
  priority?: SupportTicketPriorityDto;

  @IsOptional()
  @IsInt()
  @Min(1)
  responseTimeMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  resolutionTimeMinutes?: number;

  @IsOptional()
  @IsBoolean()
  businessHoursOnly?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class SLAPolicyQueryDto {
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
  @IsEnum(SLAPolicyStatusDto)
  status?: SLAPolicyStatusDto;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateSLACalendarDto {
  @IsString()
  name: string;

  @IsDateString()
  date: string;

  @IsBoolean()
  isWorkingDay: boolean;

  @IsOptional()
  @IsString()
  startTime?: string;

  @IsOptional()
  @IsString()
  endTime?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class SLAEventQueryDto {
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
  @IsEnum(SLAEventTypeDto)
  eventType?: SLAEventTypeDto;
}

export type SLAPolicyType = {
  id: string;
  organizationId: string;
  name: string;
  category: string;
  priority: string;
  responseTimeMinutes: number;
  resolutionTimeMinutes: number;
  businessHoursOnly: boolean;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SLACalendarType = {
  id: string;
  organizationId: string;
  name: string;
  date: string;
  isWorkingDay: boolean;
  startTime: string | null;
  endTime: string | null;
  description: string | null;
};

export type SLAEventType = {
  id: string;
  ticketId: string;
  policyId: string | null;
  eventType: string;
  occurredAt: string;
  resolvedAt: string | null;
  minutesElapsed: number | null;
  escalatedToId: string | null;
};

export type SLACalculationResult = {
  responseDueAt: string | null;
  resolutionDueAt: string | null;
  isBreached: boolean;
  minutesToResponse: number | null;
  minutesToResolution: number | null;
};

export type SLAPerformanceMetrics = {
  totalTickets: number;
  resolvedWithinSLA: number;
  resolvedBeyondSLA: number;
  breachedTickets: number;
  averageResponseTimeMinutes: number;
  averageResolutionTimeMinutes: number;
  slaComplianceRate: number;
};
