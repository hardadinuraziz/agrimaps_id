import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, Min } from 'class-validator';
import { BillingPlans, type BillingPlan } from '../billing.types.js';

export class PlanQuoteDto {
  @ApiProperty({ enum: Object.values(BillingPlans), example: BillingPlans.ENTERPRISE })
  @IsEnum(BillingPlans)
  plan: BillingPlan;

  @ApiPropertyOptional({
    description: 'Total organization area in hectares; required for corporate quotes.',
    example: 1500,
    minimum: 0.000001,
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0.000001)
  areaHectares?: number;
}
