import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CreateFieldDto } from './dto/create-field.dto.js';
import { UpdateFieldDto } from './dto/update-field.dto.js';
import { FieldsService } from './fields.service.js';

@ApiTags('Fields')
@Controller('farms/:farmId/fields')
@UseGuards(JwtAuthGuard)
export class FieldsController {
  constructor(private readonly fieldsService: FieldsService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get field plot totals for a farm' })
  @ApiParam({ name: 'farmId', type: String })
  getSummary(
    @Param('farmId') farmId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.fieldsService.getFieldPlotSummary(farmId, request.user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'Get all fields for a farm' })
  @ApiParam({ name: 'farmId', type: String })
  findByFarm(
    @Param('farmId') farmId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.fieldsService.findByFarm(farmId, request.user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a field by id' })
  @ApiParam({ name: 'farmId', type: String })
  @ApiParam({ name: 'id', type: String })
  findOne(
    @Param('farmId') farmId: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.fieldsService.findOne(id, farmId, request.user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create a field for a farm' })
  @ApiParam({ name: 'farmId', type: String })
  @ApiBody({ type: CreateFieldDto })
  create(
    @Param('farmId') farmId: string,
    @Body() dto: CreateFieldDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.fieldsService.create(farmId, request.user.sub, {
      name: dto.name,
      fieldCode: dto.fieldCode,
      cropType: dto.cropType,
      plantingDate: dto.plantingDate,
      harvestDate: dto.harvestDate,
      status: dto.status,
      areaHectares: dto.areaHectares,
      perimeterMeters: dto.perimeterMeters,
      boundaryGeoJson: dto.boundaryGeoJson,
    });
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a field' })
  @ApiParam({ name: 'farmId', type: String })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UpdateFieldDto })
  update(
    @Param('farmId') farmId: string,
    @Param('id') id: string,
    @Body() dto: UpdateFieldDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.fieldsService.update(
      id,
      farmId,
      request.user.sub,
      {
        name: dto.name,
        fieldCode: dto.fieldCode,
        cropType: dto.cropType,
        plantingDate: dto.plantingDate,
        harvestDate: dto.harvestDate,
        status: dto.status,
        areaHectares: dto.areaHectares,
        perimeterMeters: dto.perimeterMeters,
        boundaryGeoJson: dto.boundaryGeoJson,
      },
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a field' })
  @ApiParam({ name: 'farmId', type: String })
  @ApiParam({ name: 'id', type: String })
  remove(
    @Param('farmId') farmId: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.fieldsService.remove(id, farmId, request.user.sub);
  }
}
