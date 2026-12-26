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

export type PaymentVerificationStatus =
  | 'VERIFIED'
  | 'PENDING'
  | 'FAILED'
  | 'REFUNDED'
  | 'DUPLICATE';

export class ActivateSubscriptionDto {
  @ApiProperty({
    description: 'Provider payment ID that was verified.',
    example: 'pi_1234567890',
  })
  @IsString()
  @IsNotEmpty()
  providerPaymentId: string;

  @ApiProperty({
    description: 'Provider name (stripe, midtrans, xendit).',
    example: 'stripe',
  })
  @IsString()
  @IsIn(['stripe', 'midtrans', 'xendit'] as const)
  provider: string;

  @ApiProperty({
    description: 'Verification status.',
    example: 'VERIFIED',
    enum: ['VERIFIED', 'PENDING', 'FAILED', 'REFUNDED', 'DUPLICATE'],
  })
  @IsString()
  @IsIn(['VERIFIED', 'PENDING', 'FAILED', 'REFUNDED', 'DUPLICATE'] as const)
  verificationStatus: PaymentVerificationStatus;

  @ApiPropertyOptional({
    description: 'Invoice ID associated with this payment.',
    example: 'inv_123',
  })
  @IsOptional()
  @IsString()
  invoiceId?: string;

  @ApiPropertyOptional({
    description: 'Subscription ID to activate (if known).',
    example: 'sub_123',
  })
  @IsOptional()
  @IsString()
  subscriptionId?: string;

  @ApiPropertyOptional({
    description: 'Authorized trial activation (bypasses payment).',
    example: false,
  })
  @IsOptional()
  @IsEnum([true, false] as const)
  trialActivation?: boolean;

  @ApiPropertyOptional({
    description: 'Contract activation reference (enterprise).',
    example: 'CTR-2026-001',
  })
  @IsOptional()
  @IsString()
  contractReference?: string;
}

export class RefundPaymentDto {
  @ApiProperty({
    description: 'Payment ID to refund.',
    example: 'pay_123',
  })
  @IsString()
  @IsNotEmpty()
  paymentId: string;

  @ApiPropertyOptional({
    description: 'Refund amount in minor units (full refund if omitted).',
    example: 100000,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  amountMinor?: number;

  @ApiPropertyOptional({
    description: 'Reason for the refund.',
    example: 'Customer requested cancellation.',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}
