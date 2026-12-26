import {
  IsString,
  IsOptional,
  IsEnum,
  IsInt,
  Min,
  Max,
  IsBoolean,
  IsDateString,
  IsObject,
  IsArray,
} from 'class-validator';

export enum RefreshJobTypeDto {
  FULL_SYNC = 'FULL_SYNC',
  INCREMENTAL_SYNC = 'INCREMENTAL_SYNC',
  KPI_COMPUTE = 'KPI_COMPUTE',
  DATA_QUALITY = 'DATA_QUALITY',
}

export enum RefreshJobStatusDto {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum MetricAggregationDto {
  COUNT = 'COUNT',
  SUM = 'SUM',
  AVG = 'AVG',
  MIN = 'MIN',
  MAX = 'MAX',
}

export enum MetricUnitDto {
  COUNT = 'COUNT',
  CURRENCY = 'CURRENCY',
  PERCENT = 'PERCENT',
  RATIO = 'RATIO',
  SECONDS = 'SECONDS',
  MINUTES = 'MINUTES',
  HOURS = 'HOURS',
  DAYS = 'DAYS',
}

export enum DataQualityStatusDto {
  PASS = 'PASS',
  WARN = 'WARN',
  FAIL = 'FAIL',
}

export enum GranularityDto {
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
  QUARTERLY = 'QUARTERLY',
  YEARLY = 'YEARLY',
}

export class CreateRefreshJobDto {
  @IsString()
  jobType: RefreshJobTypeDto;

  @IsOptional()
  @IsString()
  sourceModule?: string;
}

export class UpdateRefreshJobDto {
  @IsOptional()
  @IsEnum(RefreshJobStatusDto)
  status?: RefreshJobStatusDto;

  @IsOptional()
  @IsDateString()
  startedAt?: string;

  @IsOptional()
  @IsDateString()
  completedAt?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  recordsProcessed?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  recordsInserted?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  recordsUpdated?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  errorCount?: number;

  @IsOptional()
  @IsString()
  errorMessage?: string;

  @IsOptional()
  @IsObject()
  errorDetails?: Record<string, any>;
}

export class RefreshJobQueryDto {
  @IsOptional()
  @IsEnum(RefreshJobTypeDto)
  jobType?: RefreshJobTypeDto;

  @IsOptional()
  @IsEnum(RefreshJobStatusDto)
  status?: RefreshJobStatusDto;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  take?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  skip?: number;
}

export class CreateMetricDefinitionDto {
  @IsString()
  key: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  formula: string;

  @IsEnum(MetricAggregationDto)
  aggregation: MetricAggregationDto;

  @IsEnum(MetricUnitDto)
  unit: MetricUnitDto;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsString()
  sourceEntity: string;

  @IsOptional()
  @IsString()
  sourceField?: string;

  @IsOptional()
  @IsObject()
  filters?: Record<string, any>;

  @IsString()
  category: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateMetricDefinitionDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  formula?: string;

  @IsOptional()
  @IsEnum(MetricAggregationDto)
  aggregation?: MetricAggregationDto;

  @IsOptional()
  @IsEnum(MetricUnitDto)
  unit?: MetricUnitDto;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  sourceEntity?: string;

  @IsOptional()
  @IsString()
  sourceField?: string;

  @IsOptional()
  @IsObject()
  filters?: Record<string, any>;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class MetricDefinitionQueryDto {
  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  take?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  skip?: number;
}

export class ComputeKpiDto {
  @IsString()
  metricDefinitionId: string;

  @IsOptional()
  @IsEnum(GranularityDto)
  granularity?: GranularityDto;

  @IsOptional()
  @IsDateString()
  periodStart?: string;

  @IsOptional()
  @IsDateString()
  periodEnd?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  priority?: string;

  @IsOptional()
  @IsString()
  stage?: string;
}

export class AnalyticsSnapshotQueryDto {
  @IsOptional()
  @IsString()
  metricKey?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsEnum(GranularityDto)
  granularity?: GranularityDto;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  take?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  skip?: number;
}

export class CreateDataQualityCheckDto {
  @IsString()
  checkName: string;

  @IsString()
  entityType: string;

  @IsString()
  checkType: string;

  @IsEnum(DataQualityStatusDto)
  status: DataQualityStatusDto;

  @IsOptional()
  @IsInt()
  @Min(0)
  recordCount?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  issueCount?: number;

  @IsOptional()
  @IsObject()
  details?: Record<string, any>;
}

export class DataQualityCheckQueryDto {
  @IsOptional()
  @IsString()
  entityType?: string;

  @IsOptional()
  @IsString()
  checkType?: string;

  @IsOptional()
  @IsEnum(DataQualityStatusDto)
  status?: DataQualityStatusDto;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  take?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  skip?: number;
}
