import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export type InvoiceStatus = 'DRAFT' | 'OPEN' | 'PAID' | 'VOID' | 'REFUNDED';

export interface InvoiceLineItem {
  description: string;
  type: 'PLAN' | 'ADD_ON' | 'DISCOUNT' | 'TAX';
  amountMinor: number;
  currency: string;
  quantity?: number;
  metadata?: Record<string, unknown>;
}

export class CreateInvoiceDto {
  @ApiProperty({
    description: 'Subscription ID this invoice belongs to.',
    example: 'sub_123',
  })
  @IsString()
  @IsNotEmpty()
  subscriptionId: string;

  @ApiPropertyOptional({
    description: 'Line items for the invoice.',
    type: [Object],
  })
  @IsOptional()
  @IsArray()
  lineItems?: InvoiceLineItem[];

  @ApiPropertyOptional({
    description: 'Discount amount in minor units.',
    example: 250000,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  discountAmountMinor?: number;

  @ApiPropertyOptional({
    description: 'Tax amount in minor units.',
    example: 275000,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  taxAmountMinor?: number;

  @ApiPropertyOptional({
    description: 'Due date for the invoice.',
    example: '2026-12-31T23:59:59Z',
  })
  @IsOptional()
  @IsString()
  dueAt?: string;

  @ApiPropertyOptional({
    description: 'Billing period start date.',
    example: '2026-11-01T00:00:00Z',
  })
  @IsOptional()
  @IsString()
  periodStart?: string;

  @ApiPropertyOptional({
    description: 'Billing period end date.',
    example: '2026-11-30T23:59:59Z',
  })
  @IsOptional()
  @IsString()
  periodEnd?: string;
}

export class UpdateInvoiceStatusDto {
  @ApiProperty({
    description: 'New invoice status.',
    example: 'PAID',
    enum: ['DRAFT', 'OPEN', 'PAID', 'VOID', 'REFUNDED'],
  })
  @IsString()
  @IsIn(['DRAFT', 'OPEN', 'PAID', 'VOID', 'REFUNDED'] as const)
  status: InvoiceStatus;

  @ApiPropertyOptional({
    description: 'Payment date (required when status is PAID).',
    example: '2026-11-15T10:30:00Z',
  })
  @IsOptional()
  @IsString()
  paidAt?: string;

  @ApiPropertyOptional({
    description: 'Provider payment ID for reconciliation.',
    example: 'pi_1234567890',
  })
  @IsOptional()
  @IsString()
  providerPaymentId?: string;

  @ApiPropertyOptional({
    description: 'Provider name for reconciliation.',
    example: 'stripe',
  })
  @IsOptional()
  @IsString()
  provider?: string;
}
