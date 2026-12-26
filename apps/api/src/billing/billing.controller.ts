import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { BillingService } from './billing.service.js';
import { CheckFeatureAccessDto } from './dto/check-feature-access.dto.js';
import { PlanQuoteDto } from './dto/plan-quote.dto.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';

@ApiTags('Billing')
@Controller('billing')
export class BillingController {
  constructor(
    private readonly billingService: BillingService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  @Get('plans')
  @ApiOperation({ summary: 'List all available paid plans and their features' })
  getPlans() {
    return this.billingService.getPlans();
  }

  @Post('quote')
  @ApiOperation({ summary: 'Calculate a monthly plan quote in Indonesian rupiah' })
  @ApiBody({ type: PlanQuoteDto })
  quote(@Body() dto: PlanQuoteDto) {
    return this.billingService.getQuote(dto.plan, dto.areaHectares);
  }

  @Get('subscription')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Fetch the authenticated user or organization subscription' })
  async getSubscription(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
  ) {
    if (organizationId) {
      await this.organizationAccess.requireMembership(
        organizationId,
        request.user.sub,
      );
    }
    return this.billingService.getSubscription(request.user.sub, organizationId);
  }

  @Post('access-check')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Check whether a feature is enabled for a user' })
  @ApiBody({ type: CheckFeatureAccessDto })
  async checkFeatureAccess(
    @Body() dto: CheckFeatureAccessDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (dto.organizationId) {
      await this.organizationAccess.requireMembership(
        dto.organizationId,
        request.user.sub,
      );
    }
    return this.billingService.getFeatureAccess(
      request.user.sub,
      dto.feature,
      dto.organizationId,
    );
  }
}
