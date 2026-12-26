import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Delete,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { MarketplaceService } from './services/marketplace.service.js';

@ApiTags('Agriculture - Marketplace')
@Controller('agriculture/marketplace')
@UseGuards(JwtAuthGuard)
export class MarketplaceController {
  constructor(private readonly marketplace: MarketplaceService) {}

  @Post('listings')
  @ApiOperation({ summary: 'Create a marketplace listing' })
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      sellerId: string;
      title: string;
      description?: string;
      category: string;
      quantity?: number;
      unit?: string;
      price: number;
      currency?: string;
      location?: string;
      latitude?: number;
      longitude?: number;
      status?: string;
      images?: any;
      metadata?: any;
    },
  ) {
    return this.marketplace.create(body, request.user.sub);
  }

  @Get('listings')
  @ApiOperation({ summary: 'List marketplace listings' })
  async list(
    @Query('organizationId') organizationId?: string,
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.marketplace.list({
      organizationId,
      category,
      status,
      search,
      minPrice: minPrice !== undefined ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice !== undefined ? parseFloat(maxPrice) : undefined,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Get('listings/:listingId')
  @ApiOperation({ summary: 'Get a marketplace listing by ID' })
  async getOne(@Param('listingId') listingId: string) {
    return this.marketplace.getOne(listingId);
  }

  @Put('listings/:listingId')
  @ApiOperation({ summary: 'Update a marketplace listing' })
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('listingId') listingId: string,
    @Body() body: {
      title?: string;
      description?: string;
      category?: string;
      quantity?: number;
      unit?: string;
      price?: number;
      currency?: string;
      location?: string;
      latitude?: number;
      longitude?: number;
      status?: string;
      images?: any;
      metadata?: any;
    },
  ) {
    return this.marketplace.update(listingId, body, request.user.sub);
  }

  @Delete('listings/:listingId')
  @ApiOperation({ summary: 'Delete a marketplace listing' })
  async delete(
    @Req() request: AuthenticatedRequest,
    @Param('listingId') listingId: string,
  ) {
    return this.marketplace.delete(listingId, request.user.sub);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get marketplace statistics' })
  async getStats(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
  ) {
    return this.marketplace.getStats(organizationId, request.user.sub);
  }
}
