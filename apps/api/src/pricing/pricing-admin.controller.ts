import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { PricingService } from './pricing.service.js';
import type {
  AddOnInput,
  AnnualPriceInput,
  FeatureInput,
  PlanInput,
  PlanLimits,
  PriceInput,
} from './pricing.service.js';

@ApiTags('Pricing Admin')
@Controller('admin/pricing')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class PricingAdminController {
  constructor(private readonly service: PricingService) {}

  @Post('seed')
  @ApiOperation({ summary: 'Idempotently seed initial example pricing, features and add-ons' })
  seed() {
    return this.service.seedInitialPricing();
  }

  // Plans
  @Get('plans')
  @ApiOperation({ summary: 'List plans with their prices' })
  listPlans(@Query('includeInactive') includeInactive?: string) {
    return this.service.listPlans(includeInactive === 'true');
  }

  @Post('plans')
  @ApiOperation({ summary: 'Create a plan' })
  createPlan(@Body() body: PlanInput) {
    return this.service.createPlan(body);
  }

  @Put('plans/:id')
  @ApiOperation({ summary: 'Update a plan' })
  updatePlan(@Body() body: PlanInput & { id: string }, @Param('id') id: string) {
    return this.service.updatePlan(id, body);
  }

  @Put('plans/:id/active')
  @ApiOperation({ summary: 'Activate or deactivate a plan' })
  setPlanActive(
    @Param('id') id: string,
    @Body() body: { isActive: boolean },
  ) {
    return this.service.setPlanActive(id, body.isActive);
  }

  // Plan features (assignment)
  @Put('plans/:id/features')
  @ApiOperation({ summary: 'Replace the set of features granted by a plan' })
  setPlanFeatures(
    @Param('id') id: string,
    @Body() body: { keys: string[] },
  ) {
    return this.service.setPlanFeatures(id, body.keys ?? []);
  }

  @Post('plans/:id/features')
  @ApiOperation({ summary: 'Grant a single feature to a plan' })
  addPlanFeature(
    @Param('id') id: string,
    @Body() body: { key: string },
  ) {
    return this.service.addPlanFeature(id, body.key);
  }

  @Delete('plans/:id/features/:key')
  @ApiOperation({ summary: 'Revoke a single feature from a plan' })
  removePlanFeature(
    @Param('id') id: string,
    @Param('key') key: string,
  ) {
    return this.service.removePlanFeature(id, key);
  }

  // Plan limits (resource / AI / storage / user / farm / field quotas)
  @Put('plans/:id/limits')
  @ApiOperation({ summary: 'Replace a plan\'s resource/quota limits' })
  setPlanLimits(@Param('id') id: string, @Body() body: PlanLimits) {
    return this.service.setPlanLimits(id, body);
  }

  // Annual discount
  @Get('plans/:id/annual-discount')
  @ApiOperation({ summary: 'Compute the annual discount from effective monthly/yearly prices' })
  getAnnualDiscount(
    @Param('id') id: string,
    @Query('currency') currency: string,
  ) {
    return this.service.getAnnualDiscount(id, currency);
  }

  @Post('plans/:id/annual-prices')
  @ApiOperation({ summary: 'Create a fixed/promotional annual price with an optional campaign window' })
  createAnnualPrice(
    @Param('id') id: string,
    @Body() body: Omit<AnnualPriceInput, 'planId'>,
  ) {
    return this.service.createAnnualPrice({ ...body, planId: id });
  }

  // Prices
  @Get('plans/:id/prices')
  @ApiOperation({ summary: 'List all prices (including drafts/archived) for a plan' })
  listPrices(@Param('id') id: string) {
    return this.service.listPrices(id);
  }

  @Post('prices')
  @ApiOperation({ summary: 'Create a price (versioned; defaults to DRAFT)' })
  createPrice(@Body() body: PriceInput, @Req() request: AuthenticatedRequest) {
    return this.service.createPrice(body);
  }

  @Post('prices/:id/publish')
  @ApiOperation({ summary: 'Publish a price (archives any prior published price for the same key)' })
  publishPrice(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.publishPrice(id, request.user.sub);
  }

  @Post('prices/:id/archive')
  @ApiOperation({ summary: 'Archive a price' })
  archivePrice(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.service.archivePrice(id, request.user.sub);
  }

  @Get('prices/effective')
  @ApiOperation({ summary: 'Resolve the effective published price for a plan/currency/interval' })
  getEffectivePrice(
    @Query('planId') planId: string,
    @Query('currency') currency: string,
    @Query('interval') interval: 'MONTHLY' | 'YEARLY',
  ) {
    return this.service.getEffectivePrice(planId, currency, interval);
  }

  // Features
  @Get('features')
  @ApiOperation({ summary: 'List feature catalog' })
  listFeatures(@Query('category') category?: string) {
    return this.service.listFeatures(category);
  }

  @Post('features')
  @ApiOperation({ summary: 'Create a feature in the catalog' })
  createFeature(@Body() body: FeatureInput) {
    return this.service.createFeature(body);
  }

  @Put('features/:id')
  @ApiOperation({ summary: 'Update a feature' })
  updateFeature(
    @Param('id') id: string,
    @Body() body: FeatureInput & { id: string },
  ) {
    return this.service.updateFeature(id, body);
  }

  // Add-ons
  @Get('add-ons')
  @ApiOperation({ summary: 'List add-ons' })
  listAddOns(@Query('includeInactive') includeInactive?: string) {
    return this.service.listAddOns(includeInactive === 'true');
  }

  @Post('add-ons')
  @ApiOperation({ summary: 'Create an add-on' })
  createAddOn(@Body() body: AddOnInput) {
    return this.service.createAddOn(body);
  }

  @Put('add-ons/:id')
  @ApiOperation({ summary: 'Update an add-on' })
  updateAddOn(
    @Param('id') id: string,
    @Body() body: AddOnInput & { id: string },
  ) {
    return this.service.updateAddOn(id, body);
  }

  @Put('add-ons/:id/active')
  @ApiOperation({ summary: 'Activate or deactivate an add-on' })
  setAddOnActive(
    @Param('id') id: string,
    @Body() body: { isActive: boolean },
  ) {
    return this.service.setAddOnActive(id, body.isActive);
  }

  @Get('add-ons/:id')
  @ApiOperation({ summary: 'Get an add-on detail (with category and billing type)' })
  getAddOn(@Param('id') id: string) {
    return this.service.getAddOn(id);
  }

  // Public catalog preview
  @Get('catalog-preview')
  @ApiOperation({ summary: 'Preview the customer-facing catalog (published prices only)' })
  catalogPreview() {
    return this.service.getPublicCatalog();
  }
}