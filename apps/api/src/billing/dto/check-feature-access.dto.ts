import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import {
  BillingFeatures,
  type BillingFeature,
} from '../billing.types.js';

export class CheckFeatureAccessDto {
  @ApiProperty({
    description: 'Feature identifier to check.',
    enum: Object.values(BillingFeatures),
    example: 'satellite_imagery',
  })
  @IsEnum(BillingFeatures)
  feature: BillingFeature;

  @ApiPropertyOptional({ example: 'org_123' })
  @IsOptional()
  @IsString()
  organizationId?: string;
}
