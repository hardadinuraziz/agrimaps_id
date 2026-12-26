import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PricingService } from './pricing.service.js';

@ApiTags('Pricing')
@Controller('pricing')
export class PricingController {
  constructor(private readonly service: PricingService) {}

  /**
   * Public catalog. Intentionally unauthenticated: it exposes only active plans
   * with PUBLISHED STANDARD prices, available features, and active add-ons —
   * never drafts, archived prices, or unpublished plans.
   */
  @Get('catalog')
  @ApiOperation({
    summary: 'Customer-facing pricing catalog (published prices, available features, active add-ons)',
  })
  getCatalog() {
    return this.service.getPublicCatalog();
  }
}