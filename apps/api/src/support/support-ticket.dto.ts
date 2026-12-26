import {
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';

export enum SupportTicketStatusDto {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export enum SupportTicketPriorityDto {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum SupportTicketCategoryDto {
  TECHNICAL = 'TECHNICAL',
  BILLING = 'BILLING',
  FEATURE_REQUEST = 'FEATURE_REQUEST',
  BUG_REPORT = 'BUG_REPORT',
  GENERAL = 'GENERAL',
}

export class CreateSupportTicketDto {
  @IsString()
  subject: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsEnum(SupportTicketPriorityDto)
  priority?: SupportTicketPriorityDto;

  @IsOptional()
  @IsEnum(SupportTicketCategoryDto)
  category?: SupportTicketCategoryDto;

  @IsOptional()
  @IsString()
  customerLifecycleId?: string;
}

export class UpdateSupportTicketDto {
  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(SupportTicketStatusDto)
  status?: SupportTicketStatusDto;

  @IsOptional()
  @IsEnum(SupportTicketPriorityDto)
  priority?: SupportTicketPriorityDto;

  @IsOptional()
  @IsEnum(SupportTicketCategoryDto)
  category?: SupportTicketCategoryDto;
}

export class AssignSupportTicketDto {
  @IsString()
  assigneeId: string;
}
