import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export type ReconciliationStatus =
  | 'PENDING'
  | 'MATCHED'
  | 'UNMATCHED'
  | 'RESOLVED';

export interface ReconciliationEntry {
  providerTransactionId: string;
  provider: string;
  grossAmountMinor: number;
  providerFeeMinor: number;
  netAmountMinor: number;
  currency: string;
  settlementDate: string | null;
  status: ReconciliationStatus;
  invoiceId: string | null;
  paymentId: string | null;
  matchedAt: string | null;
  notes: string | null;
}

export class ReconcileTransactionDto {
  @ApiProperty({
    description: 'Provider transaction ID.',
    example: 'ch_1234567890',
  })
  @IsString()
  @IsNotEmpty()
  providerTransactionId: string;

  @ApiProperty({
    description: 'Provider name.',
    example: 'stripe',
  })
  @IsString()
  @IsIn(['stripe', 'midtrans', 'xendit'] as const)
  provider: string;

  @ApiProperty({
    description: 'Gross transaction amount in minor units.',
    example: 2500000,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  grossAmountMinor?: number;

  @ApiProperty({
    description: 'Provider fee in minor units.',
    example: 75000,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  providerFeeMinor?: number;

  @ApiProperty({
    description: 'Currency.',
    example: 'IDR',
  })
  @IsString()
  currency: string;

  @ApiPropertyOptional({
    description: 'Settlement date.',
    example: '2026-11-15T10:30:00Z',
  })
  @IsOptional()
  @IsString()
  settlementDate?: string;

  @ApiPropertyOptional({
    description: 'Associated invoice ID.',
    example: 'inv_123',
  })
  @IsOptional()
  @IsString()
  invoiceId?: string;

  @ApiPropertyOptional({
    description: 'Associated payment ID.',
    example: 'pay_123',
  })
  @IsOptional()
  @IsString()
  paymentId?: string;

  @ApiPropertyOptional({
    description: 'Reconciliation notes.',
    example: 'Matched against invoice inv_123.',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class ReconciliationSummaryDto {
  @ApiProperty()
  totalGrossMinor: number;

  @ApiProperty()
  totalProviderFeesMinor: number;

  @ApiProperty()
  totalNetMinor: number;

  @ApiProperty()
  totalRefundsMinor: number;

  @ApiProperty()
  byStatus: Record<ReconciliationStatus, number>;

  @ApiProperty()
  byProvider: Record<string, number>;

  @ApiProperty()
  unreconciledCount: number;
}
