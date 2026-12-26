import {
  Body,
  Controller,
  Delete,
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
import { AddOnMarketplaceService } from './addon-marketplace.service.js';
import type {
  PurchaseMarketplaceAddOnInput,
} from './addon-marketplace.service.js';

@ApiTags('Add-on Marketplace')
@Controller('add-ons/marketplace')
@UseGuards(JwtAuthGuard)
export class AddOnMarketplaceController {
  constructor(
    private readonly marketplace: AddOnMarketplaceService,
  ) {}

  private userId(request: AuthenticatedRequest): string {
    return request.user.sub;
  }

  @Get()
  @ApiOperation({ summary: 'List the categorized add-on marketplace catalog' })
  listCatalog() {
    return this.marketplace.listMarketplaceAddOns();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an add-on detail from the marketplace' })
  getDetail(@Param('id') id: string) {
    return this.marketplace.getMarketplaceAddOn(id);
  }

  @Post('purchase')
  @ApiOperation({
    summary:
      'Purchase an add-on: verifies subscription scope, activates entitlement and records billing history',
  })
  purchase(
    @Req() request: AuthenticatedRequest,
    @Body() body: PurchaseMarketplaceAddOnInput,
  ) {
    return this.marketplace.purchaseMarketplaceAddOn(
      this.userId(request),
      body,
    );
  }

  @Get('my')
  @ApiOperation({ summary: 'List the caller\'s active add-ons' })
  listMyAddOns(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.marketplace.listMyAddOns(this.userId(request), organizationId);
  }

  @Delete('my/:subscriptionAddOnId')
  @ApiOperation({ summary: 'Cancel one of the caller\'s purchased add-ons' })
  cancelMyAddOn(
    @Req() request: AuthenticatedRequest,
    @Param('subscriptionAddOnId') subscriptionAddOnId: string,
  ) {
    return this.marketplace.cancelMyAddOn(
      subscriptionAddOnId,
      this.userId(request),
    );
  }

  @Get('usage-status')
  @ApiOperation({ summary: 'Usage status vs entitlement limits' })
  usageStatus(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.marketplace.getUsageStatus(
      this.userId(request),
      organizationId,
    );
  }

  @Get('renewal-info')
  @ApiOperation({ summary: 'Subscription renewal information and active add-ons' })
  renewalInfo(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.marketplace.getRenewalInfo(
      this.userId(request),
      organizationId,
    );
  }
}