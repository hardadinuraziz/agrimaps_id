import {
  IsEnum,
  IsOptional,
  IsString,
  IsDateString,
} from 'class-validator';

export enum CustomerFollowUpStatusDto {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  OVERDUE = 'OVERDUE',
  CANCELLED = 'CANCELLED',
}

export enum CustomerFollowUpPriorityDto {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export class CreateCustomerFollowUpDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(CustomerFollowUpStatusDto)
  status?: CustomerFollowUpStatusDto;

  @IsOptional()
  @IsEnum(CustomerFollowUpPriorityDto)
  priority?: CustomerFollowUpPriorityDto;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

export class UpdateCustomerFollowUpDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(CustomerFollowUpStatusDto)
  status?: CustomerFollowUpStatusDto;

  @IsOptional()
  @IsEnum(CustomerFollowUpPriorityDto)
  priority?: CustomerFollowUpPriorityDto;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
