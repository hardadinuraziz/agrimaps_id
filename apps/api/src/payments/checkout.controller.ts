import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CheckoutService } from './checkout.service.js';
import { CreateCheckoutSessionDto } from './dto/create-checkout-session.dto.js';
import type { CheckoutSnapshot } from './checkout.service.js';

@ApiTags('Checkout')
@Controller('checkout')
@UseGuards(JwtAuthGuard)
export class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  @Post('session')
  @ApiOperation({ summary: 'Create a checkout session with price snapshot' })
  @ApiBody({ type: CreateCheckoutSessionDto })
  async createSession(
    @Body() dto: CreateCheckoutSessionDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.checkout.createCheckoutSession(request.user.sub, {
      plan: dto.plan,
      interval: dto.interval,
      currency: dto.currency,
      addOnKeys: dto.addOnKeys,
      discountCode: dto.discountCode,
      taxRate: dto.taxRate,
      organizationId: dto.organizationId,
      areaHectares: dto.areaHectares,
      provider: dto.provider,
    });
  }

  @Get('snapshot/:snapshotId')
  @ApiOperation({ summary: 'Retrieve a persisted checkout price snapshot' })
  async getSnapshot(
    @Param('snapshotId') snapshotId: string,
  ) {
    return this.checkout.getSnapshot(snapshotId);
  }
}
