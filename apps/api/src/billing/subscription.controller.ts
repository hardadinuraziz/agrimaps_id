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
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { SubscriptionService } from './subscription.service.js';
import type {
  ChangePlanInput,
  CreateSubscriptionInput,
  ProrationModeValue,
} from './subscription.service.js';
import { EntitlementService } from './entitlement.service.js';

@ApiTags('Subscriptions')
@Controller('subscriptions')
@UseGuards(JwtAuthGuard)
export class SubscriptionController {
  constructor(
    private readonly service: SubscriptionService,
    private readonly entitlements: EntitlementService,
  ) {}

  private userId(request: AuthenticatedRequest): string {
    return request.user.sub;
  }

  @Get('me')
  @ApiOperation({ summary: 'Current subscription for the caller (or organization)' })
  getMySubscription(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.service.getSubscription(this.userId(request), organizationId);
  }

  @Get('entitlements')
  @ApiOperation({ summary: 'Entitlement resolution + data access mode for the caller' })
  async getEntitlements(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
  ) {
    const userId = this.userId(request);
    const [resolution, accessMode] = await Promise.all([
      this.entitlements.checkEntitlements(userId, organizationId),
      this.entitlements.resolveAccessMode(userId, organizationId),
    ]);
    return { ...resolution, accessMode };
  }

  @Get('access-mode')
  @ApiOperation({ summary: 'Resolve data access mode (FULL or READ_ONLY)' })
  getAccessMode(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.entitlements.resolveAccessMode(this.userId(request), organizationId);
  }

  @Get('quota')
  @ApiOperation({ summary: 'Check a usage quota for the caller' })
  checkQuota(
    @Req() request: AuthenticatedRequest,
    @Query('metric') metric: string,
    @Query('quantity') quantityParam?: string,
    @Query('organizationId') organizationId?: string,
  ) {
    const quantity = quantityParam ? Number.parseInt(quantityParam, 10) : 1;
    return this.entitlements.checkQuota(
      this.userId(request),
      metric,
      quantity,
      organizationId,
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create or update a subscription (individual or organization)' })
  create(@Req() request: AuthenticatedRequest, @Body() body: CreateSubscriptionInput) {
    return this.service.createSubscription({
      ...body,
      userId: body.organizationId ? undefined : this.userId(request),
      actorId: this.userId(request),
    });
  }

  @Post('change-plan')
  @ApiOperation({ summary: 'Upgrade or downgrade a plan (configurable timing + proration)' })
  changePlan(
    @Req() request: AuthenticatedRequest,
    @Body() body: Omit<ChangePlanInput, 'actorId'>,
  ) {
    return this.service.changePlan({ ...body, actorId: this.userId(request) });
  }

  @Get('change-plan/preview')
  @ApiOperation({ summary: 'Preview the proration of a plan change' })
  previewPlanChange(
    @Req() request: AuthenticatedRequest,
    @Query('subscriptionId') subscriptionId: string,
    @Query('toPlan') toPlan: string,
    @Query('proration') proration: ProrationModeValue = 'PRORATE',
  ) {
    return this.service.previewPlanChange(
      subscriptionId,
      toPlan,
      proration,
      this.userId(request),
    );
  }

  @Post('renew')
  @ApiOperation({ summary: 'Renew a subscription (applies pending plan changes, resets usage)' })
  renew(
    @Req() request: AuthenticatedRequest,
    @Body() body: { subscriptionId: string },
  ) {
    return this.service.renewSubscription(body.subscriptionId, this.userId(request));
  }

  @Post('cancel')
  @ApiOperation({ summary: 'Cancel a subscription (immediately or at period end)' })
  cancel(
    @Req() request: AuthenticatedRequest,
    @Body() body: { subscriptionId: string; immediate?: boolean },
  ) {
    return this.service.cancelSubscription(
      body.subscriptionId,
      this.userId(request),
      body.immediate ?? false,
    );
  }

  @Post('expire')
  @ApiOperation({ summary: 'Mark a subscription as expired (data becomes read-only)' })
  expire(
    @Req() request: AuthenticatedRequest,
    @Body() body: { subscriptionId: string },
  ) {
    return this.service.expireSubscription(body.subscriptionId, this.userId(request));
  }

  @Post('suspend')
  @ApiOperation({ summary: 'Suspend a subscription (data becomes read-only)' })
  suspend(
    @Req() request: AuthenticatedRequest,
    @Body() body: { subscriptionId: string },
  ) {
    return this.service.suspendSubscription(body.subscriptionId, this.userId(request));
  }

  @Post('reactivate')
  @ApiOperation({ summary: 'Reactivate a suspended or past-due subscription' })
  reactivate(
    @Req() request: AuthenticatedRequest,
    @Body() body: { subscriptionId: string },
  ) {
    return this.service.reactivateSubscription(body.subscriptionId, this.userId(request));
  }

  @Post('past-due')
  @ApiOperation({ summary: 'Mark a subscription as past due (grace period)' })
  pastDue(
    @Req() request: AuthenticatedRequest,
    @Body() body: { subscriptionId: string },
  ) {
    return this.service.markPastDue(body.subscriptionId, this.userId(request));
  }

  @Post('failed-payment')
  @ApiOperation({ summary: 'Record a failed payment (moves to past due, disables auto-renew)' })
  failedPayment(
    @Req() request: AuthenticatedRequest,
    @Body() body: { subscriptionId: string },
  ) {
    return this.service.recordFailedPayment(body.subscriptionId, this.userId(request));
  }

  @Get(':id/add-ons')
  @ApiOperation({ summary: 'List add-ons purchased for a subscription' })
  listAddOns(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.service.listAddOns(id, this.userId(request));
  }

  @Post(':id/add-ons')
  @ApiOperation({ summary: 'Purchase an add-on for a subscription' })
  purchaseAddOn(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: { addOnKey: string; quantity?: number },
  ) {
    return this.service.purchaseAddOn({
      subscriptionId: id,
      addOnKey: body.addOnKey,
      quantity: body.quantity,
      actorId: this.userId(request),
    });
  }

  @Post('add-ons/:addOnId/cancel')
  @ApiOperation({ summary: 'Cancel a purchased add-on' })
  cancelAddOn(
    @Req() request: AuthenticatedRequest,
    @Param('addOnId') addOnId: string,
  ) {
    return this.service.cancelAddOn(addOnId, this.userId(request));
  }

  @Get(':id/plan-changes')
  @ApiOperation({ summary: 'List plan change history for a subscription' })
  listPlanChanges(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.service.listPlanChanges(id, this.userId(request));
  }
}