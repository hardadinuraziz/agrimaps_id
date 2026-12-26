import {
  IsString,
  IsOptional,
  IsEnum,
  IsObject,
  IsInt,
  Min,
  Max,
} from 'class-validator';

export enum IntegrationTypeDto {
  WEATHER = 'WEATHER',
  SATELLITE = 'SATELLITE',
  PAYMENT = 'PAYMENT',
  LOGISTICS = 'LOGISTICS',
  ACCOUNTING = 'ACCOUNTING',
  OTHER = 'OTHER',
}

export enum IntegrationStatusDto {
  CONNECTED = 'CONNECTED',
  DISCONNECTED = 'DISCONNECTED',
  ERROR = 'ERROR',
}

export class CreateIntegrationDto {
  @IsEnum(IntegrationTypeDto)
  type: IntegrationTypeDto;

  @IsString()
  provider: string;

  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  credentials?: Record<string, unknown>;
}

export class UpdateIntegrationDto {
  @IsOptional()
  @IsEnum(IntegrationStatusDto)
  status?: IntegrationStatusDto;

  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  credentials?: Record<string, unknown>;
}

export class IntegrationQueryDto {
  @IsOptional()
  @IsEnum(IntegrationTypeDto)
  type?: IntegrationTypeDto;

  @IsOptional()
  @IsEnum(IntegrationStatusDto)
  status?: IntegrationStatusDto;

  @IsOptional()
  @IsString()
  provider?: string;

  @IsOptional()
  @IsString()
  @IsInt()
  @Min(1)
  @Max(100)
  take?: number;

  @IsOptional()
  @IsString()
  @IsInt()
  @Min(0)
  skip?: number;
}

export type IntegrationType = {
  id: string;
  organizationId: string;
  type: string;
  provider: string;
  status: string;
  config: Record<string, unknown>;
  credentials: Record<string, unknown>;
  lastSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
