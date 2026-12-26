import {
  IsString,
  IsOptional,
  IsArray,
  IsEnum,
  IsInt,
  Min,
  Max,
  IsBoolean,
  IsObject,
} from 'class-validator';

export enum CustomerSegmentTypeDto {
  STATIC = 'STATIC',
  DYNAMIC = 'DYNAMIC',
}

export enum CustomerSegmentOperatorDto {
  EQUALS = 'EQUALS',
  NOT_EQUALS = 'NOT_EQUALS',
  IN = 'IN',
  NOT_IN = 'NOT_IN',
  GREATER_THAN = 'GREATER_THAN',
  LESS_THAN = 'LESS_THAN',
  CONTAINS = 'CONTAINS',
}

export class SegmentRuleDto {
  @IsString()
  field: string;

  @IsEnum(CustomerSegmentOperatorDto)
  operator: CustomerSegmentOperatorDto;

  value: string | number | boolean | string[] | number[];
}

export class CreateCustomerSegmentDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(CustomerSegmentTypeDto)
  segmentType: CustomerSegmentTypeDto;

  @IsArray()
  @IsObject({ each: true })
  rules: SegmentRuleDto[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateCustomerSegmentDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(CustomerSegmentTypeDto)
  segmentType?: CustomerSegmentTypeDto;

  @IsOptional()
  @IsArray()
  @IsObject({ each: true })
  rules?: SegmentRuleDto[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CustomerSegmentQueryDto {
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
  @IsBoolean()
  isActive?: boolean;
}

export type CustomerSegmentType = {
  id: string;
  organizationId: string;
  name: string;
  description: string | null;
  segmentType: string;
  rules: any;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  memberCount: number;
};

export type CustomerSegmentMembershipType = {
  id: string;
  segmentId: string;
  customerLifecycleId: string;
  matchedAt: string;
  createdAt: string;
};

export type EvaluateSegmentResult = {
  segmentId: string;
  segmentName: string;
  memberCount: number;
  members: Array<{
    customerLifecycleId: string;
    stage: string;
    score: number | null;
  }>;
};
