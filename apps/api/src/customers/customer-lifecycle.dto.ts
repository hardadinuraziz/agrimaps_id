import {
  IsEnum,
  IsOptional,
  IsString,
  IsNumber,
  IsPositive,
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

export enum CustomerClassificationDto {
  SMALLHOLDER = 'SMALLHOLDER',
  COMMERCIAL = 'COMMERCIAL',
  ENTERPRISE = 'ENTERPRISE',
  COOPERATIVE = 'COOPERATIVE',
}

export enum CustomerSourceDto {
  WEBSITE = 'WEBSITE',
  REFERRAL = 'REFERRAL',
  MARKETING_CAMPAIGN = 'MARKETING_CAMPAIGN',
  DIRECT_SALES = 'DIRECT_SALES',
  PARTNER = 'PARTNER',
  EVENT = 'EVENT',
}

export enum CustomerPriorityDto {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  VIP = 'VIP',
}

export class CreateCustomerLifecycleDto {
  @IsOptional()
  @IsEnum(CustomerLifecycleStageDto)
  stage?: CustomerLifecycleStageDto;

  @IsOptional()
  @IsEnum(CustomerClassificationDto)
  classification?: CustomerClassificationDto;

  @IsOptional()
  @IsString()
  industry?: string;

  @IsOptional()
  @IsEnum(CustomerSourceDto)
  source?: CustomerSourceDto;

  @IsOptional()
  @IsString()
  sourceDetail?: string;

  @IsOptional()
  @IsString()
  accountManagerId?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  estimatedValueMinor?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  customerId?: string;
}

export class UpdateLifecycleStageDto {
  @IsEnum(CustomerLifecycleStageDto)
  stage: CustomerLifecycleStageDto;
}
