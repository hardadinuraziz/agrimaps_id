import {
  Body,
  Controller,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { SubscriptionActivationService } from './subscription-activation.service.js';
import {
  ActivateSubscriptionDto,
  RefundPaymentDto,
} from './dto/subscription-activation.dto.js';

@ApiTags('Subscription Activation')
@Controller('subscriptions/activation')
@UseGuards(JwtAuthGuard)
export class SubscriptionActivationController {
  constructor(
    private readonly activation: SubscriptionActivationService,
  ) {}

  @Post('activate')
  @ApiOperation({ summary: 'Activate a subscription after verified payment' })
  @ApiBody({ type: ActivateSubscriptionDto })
  async activate(
    @Body() dto: ActivateSubscriptionDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.activation.activateAfterPayment(request.user.sub, dto);
  }

  @Post('renew')
  @ApiOperation({ summary: 'Renew a subscription after verified payment' })
  async renew(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      subscriptionId: string;
      providerPaymentId: string;
      provider: string;
      amountMinor: number;
      currency: string;
    },
  ) {
    return this.activation.renewSubscription(
      request.user.sub,
      body.subscriptionId,
      body.providerPaymentId,
      body.provider,
      body.amountMinor,
      body.currency,
    );
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel a subscription' })
  async cancel(
    @Req() request: AuthenticatedRequest,
    @Body() body: { subscriptionId: string; immediate?: boolean },
  ) {
    return this.activation.cancelSubscription(
      request.user.sub,
      body.subscriptionId,
      body.immediate ?? false,
    );
  }

  @Post('refund')
  @ApiOperation({ summary: 'Refund a payment' })
  @ApiBody({ type: RefundPaymentDto })
  async refund(
    @Req() request: AuthenticatedRequest,
    @Body() dto: RefundPaymentDto,
  ) {
    return this.activation.refundPayment(
      request.user.sub,
      dto.paymentId,
      dto.amountMinor,
      dto.reason,
    );
  }
}
