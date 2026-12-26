import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export type CheckoutInterval = 'MONTHLY' | 'YEARLY';
export type CheckoutCurrency = 'IDR' | 'USD';

export class CreateCheckoutSessionDto {
  @ApiProperty({
    description: 'Plan to purchase.',
    example: 'PRO',
  })
  @IsString()
  @IsNotEmpty()
  plan: string;

  @ApiPropertyOptional({
    description: 'Billing interval: MONTHLY or YEARLY.',
    example: 'MONTHLY',
    enum: ['MONTHLY', 'YEARLY'],
  })
  @IsOptional()
  @IsIn(['MONTHLY', 'YEARLY'])
  interval?: CheckoutInterval;

  @ApiPropertyOptional({
    description: 'Billing currency.',
    example: 'IDR',
    enum: ['IDR', 'USD'],
  })
  @IsOptional()
  @IsIn(['IDR', 'USD'])
  currency?: CheckoutCurrency;

  @ApiPropertyOptional({
    description: 'Add-on keys to include in the checkout.',
    example: ['advanced_gis', 'ai_credits'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  addOnKeys?: string[];

  @ApiPropertyOptional({
    description: 'Discount code to apply.',
    example: 'WELCOME20',
  })
  @IsOptional()
  @IsString()
  discountCode?: string;

  @ApiPropertyOptional({
    description: 'Tax rate percentage (0-100).',
    example: 11,
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  taxRate?: number;

  @ApiPropertyOptional({
    description: 'Organization receiving the subscription (corporate plans).',
    example: 'org_123',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  organizationId?: string;

  @ApiPropertyOptional({
    description: 'Total organization area in hectares (corporate plans).',
    example: 1500,
    minimum: 0.000001,
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0.000001)
  areaHectares?: number;

  @ApiPropertyOptional({
    description: 'Preferred payment provider (stripe, midtrans, xendit).',
    example: 'midtrans',
  })
  @IsOptional()
  @IsString()
  provider?: 'stripe' | 'midtrans' | 'xendit' | 'mock';
}
