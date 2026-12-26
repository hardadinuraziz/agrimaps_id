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

export enum CustomerSuccessPlanStatusDto {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  PAUSED = 'PAUSED',
  CANCELLED = 'CANCELLED',
}

export enum CustomerSuccessTaskStatusDto {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  OVERDUE = 'OVERDUE',
  CANCELLED = 'CANCELLED',
}

export enum CustomerSuccessTaskPriorityDto {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export class CreateCustomerSuccessPlanDto {
  @IsString()
  customerLifecycleId: string;

  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsDateString()
  startDate: string;

  @IsOptional()
  @IsDateString()
  targetDate?: string;
}

export class UpdateCustomerSuccessPlanDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(CustomerSuccessPlanStatusDto)
  status?: CustomerSuccessPlanStatusDto;

  @IsOptional()
  @IsDateString()
  targetDate?: string;
}

export class CreateCustomerSuccessMilestoneDto {
  @IsString()
  planId: string;

  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateCustomerSuccessMilestoneDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateCustomerSuccessTaskDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  taskType?: string;

  @IsOptional()
  @IsEnum(CustomerSuccessTaskPriorityDto)
  priority?: CustomerSuccessTaskPriorityDto;

  @IsOptional()
  @IsString()
  assigneeId?: string;

  @IsOptional()
  @IsString()
  customerLifecycleId?: string;

  @IsOptional()
  @IsString()
  planId?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

export class UpdateCustomerSuccessTaskDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(CustomerSuccessTaskStatusDto)
  status?: CustomerSuccessTaskStatusDto;

  @IsOptional()
  @IsEnum(CustomerSuccessTaskPriorityDto)
  priority?: CustomerSuccessTaskPriorityDto;

  @IsOptional()
  @IsString()
  assigneeId?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

export class CustomerSuccessTaskQueryDto {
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
  @IsEnum(CustomerSuccessTaskStatusDto)
  status?: CustomerSuccessTaskStatusDto;

  @IsOptional()
  @IsEnum(CustomerSuccessTaskPriorityDto)
  priority?: CustomerSuccessTaskPriorityDto;
}

export type CustomerSuccessPlanType = {
  id: string;
  organizationId: string;
  customerLifecycleId: string;
  title: string;
  description: string | null;
  status: string;
  startDate: string;
  targetDate: string | null;
  completedAt: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  milestoneCount: number;
  taskCount: number;
};

export type CustomerSuccessMilestoneType = {
  id: string;
  planId: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  completedAt: string | null;
  status: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type CustomerSuccessTaskType = {
  id: string;
  organizationId: string;
  planId: string | null;
  customerLifecycleId: string | null;
  title: string;
  description: string | null;
  taskType: string;
  status: string;
  priority: string;
  assigneeId: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  completedAt: string | null;
  completedBy: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};
