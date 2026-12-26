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
import { HarvestService } from './services/harvest.service.js';

@ApiTags('Agriculture - Harvest')
@Controller('agriculture/harvests')
@UseGuards(JwtAuthGuard)
export class HarvestController {
  constructor(private readonly harvest: HarvestService) {}

  @Post()
  @ApiOperation({ summary: 'Create a harvest record' })
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() body: {
      organizationId: string;
      farmId: string;
      fieldId: string;
      cropCycleId: string;
      harvestDate: string | Date;
      harvestQuantity: number;
      unit: string;
      qualityGrade: string;
      rejectedQuantity?: number;
      acceptedQuantity?: number;
      batchCode?: string;
      responsibleUserId: string;
      evidenceUrl?: string;
    },
  ) {
    return this.harvest.create(body, request.user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'List harvest records' })
  async list(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId: string,
    @Query('farmId') farmId?: string,
    @Query('fieldId') fieldId?: string,
    @Query('cropCycleId') cropCycleId?: string,
    @Query('qualityGrade') qualityGrade?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.harvest.list(
      {
        organizationId,
        farmId,
        fieldId,
        cropCycleId,
        qualityGrade,
        startDate,
        endDate,
        page: page ? parseInt(page, 10) : undefined,
        limit: limit ? parseInt(limit, 10) : undefined,
      },
      request.user.sub,
    );
  }

  @Get(':harvestId')
  @ApiOperation({ summary: 'Get a harvest record by ID' })
  async getOne(
    @Req() request: AuthenticatedRequest,
    @Param('harvestId') harvestId: string,
  ) {
    return this.harvest.getOne(harvestId, request.user.sub);
  }

  @Put(':harvestId')
  @ApiOperation({ summary: 'Update a harvest record' })
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('harvestId') harvestId: string,
    @Body() body: {
      harvestDate?: string | Date;
      harvestQuantity?: number;
      unit?: string;
      qualityGrade?: string;
      rejectedQuantity?: number;
      acceptedQuantity?: number;
      batchCode?: string;
      evidenceUrl?: string;
    },
  ) {
    return this.harvest.update(harvestId, body, request.user.sub);
  }

  @Delete(':harvestId')
  @ApiOperation({ summary: 'Delete a harvest record' })
  async deleteHarvest(
    @Req() request: AuthenticatedRequest,
    @Param('harvestId') harvestId: string,
  ) {
    return this.harvest.deleteHarvest(harvestId, request.user.sub);
  }
}
