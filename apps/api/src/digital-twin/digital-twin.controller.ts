import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { DigitalTwinService } from './digital-twin.service.js';

@ApiTags('Digital Twin')
@Controller('digital-twin')
@UseGuards(JwtAuthGuard)
export class DigitalTwinController {
  constructor(private readonly dt: DigitalTwinService) {}

  // ===================== Terrain Elevation =====================

  @Get('terrain-elevation')
  @ApiOperation({ summary: 'List terrain elevation points' })
  listTerrainElevation(
    @Req() request: AuthenticatedRequest,
    @Query('fieldId') fieldId?: string,
  ) {
    return this.dt.listTerrainElevation(request.user.sub, fieldId);
  }

  @Post('terrain-elevation')
  @ApiOperation({ summary: 'Create a terrain elevation point' })
  @ApiBody({ schema: { type: 'object', properties: { fieldId: { type: 'string' }, longitude: { type: 'number' }, latitude: { type: 'number' }, elevationM: { type: 'number' }, source: { type: 'string' }, capturedAt: { type: 'string' } } } })
  createTerrainElevation(
    @Body() body: any,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.createTerrainElevation(request.user.sub, {
      fieldId: body.fieldId,
      longitude: body.longitude,
      latitude: body.latitude,
      elevationM: body.elevationM,
      source: body.source,
      capturedAt: body.capturedAt,
      createdBy: request.user.sub,
    });
  }

  // ===================== Soil Zones =====================

  @Get('soil-zones')
  @ApiOperation({ summary: 'List soil zones' })
  listSoilZones(
    @Req() request: AuthenticatedRequest,
    @Query('fieldId') fieldId?: string,
  ) {
    return this.dt.listSoilZones(request.user.sub, fieldId);
  }

  @Get('soil-zones/:id')
  @ApiOperation({ summary: 'Get a soil zone by ID' })
  @ApiParam({ name: 'id', type: String })
  getSoilZone(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.getSoilZone(id, request.user.sub);
  }

  @Post('soil-zones')
  @ApiOperation({ summary: 'Create a soil zone' })
  @ApiBody({ schema: { type: 'object' } })
  createSoilZone(
    @Body() body: any,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.createSoilZone(request.user.sub, {
      fieldId: body.fieldId,
      zoneCode: body.zoneCode,
      soilType: body.soilType,
      phLevel: body.phLevel,
      organicMatter: body.organicMatter,
      boundaryGeoJson: body.boundaryGeoJson,
      areaHectares: body.areaHectares,
      createdBy: request.user.sub,
    }, request.user.sub);
  }

  @Patch('soil-zones/:id')
  @ApiOperation({ summary: 'Update a soil zone' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ schema: { type: 'object' } })
  updateSoilZone(
    @Param('id') id: string,
    @Body() body: any,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.updateSoilZone(id, request.user.sub, body);
  }

  @Delete('soil-zones/:id')
  @ApiOperation({ summary: 'Delete a soil zone' })
  @ApiParam({ name: 'id', type: String })
  removeSoilZone(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.removeSoilZone(id, request.user.sub);
  }

  // ===================== Irrigation Zones =====================

  @Get('irrigation-zones')
  @ApiOperation({ summary: 'List irrigation zones' })
  listIrrigationZones(
    @Req() request: AuthenticatedRequest,
    @Query('fieldId') fieldId?: string,
  ) {
    return this.dt.listIrrigationZones(request.user.sub, fieldId);
  }

  @Post('irrigation-zones')
  @ApiOperation({ summary: 'Create an irrigation zone' })
  @ApiBody({ schema: { type: 'object' } })
  createIrrigationZone(
    @Body() body: any,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.createIrrigationZone(request.user.sub, {
      fieldId: body.fieldId,
      zoneCode: body.zoneCode,
      irrigationType: body.irrigationType,
      waterSource: body.waterSource,
      boundaryGeoJson: body.boundaryGeoJson,
      areaHectares: body.areaHectares,
      flowRateLps: body.flowRateLps,
      createdBy: request.user.sub,
    }, request.user.sub);
  }

  // ===================== Drainage Zones =====================

  @Get('drainage-zones')
  @ApiOperation({ summary: 'List drainage zones' })
  listDrainageZones(
    @Req() request: AuthenticatedRequest,
    @Query('fieldId') fieldId?: string,
  ) {
    return this.dt.listDrainageZones(request.user.sub, fieldId);
  }

  @Post('drainage-zones')
  @ApiOperation({ summary: 'Create a drainage zone' })
  @ApiBody({ schema: { type: 'object' } })
  createDrainageZone(
    @Body() body: any,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.createDrainageZone(request.user.sub, {
      fieldId: body.fieldId,
      zoneCode: body.zoneCode,
      drainageType: body.drainageType,
      boundaryGeoJson: body.boundaryGeoJson,
      areaHectares: body.areaHectares,
      slopePercent: body.slopePercent,
      createdBy: request.user.sub,
    }, request.user.sub);
  }

  // ===================== Infrastructure =====================

  @Get('infrastructure')
  @ApiOperation({ summary: 'List infrastructure elements' })
  listInfrastructure(
    @Req() request: AuthenticatedRequest,
    @Query('fieldId') fieldId?: string,
    @Query('farmId') farmId?: string,
  ) {
    return this.dt.listInfrastructure(request.user.sub, fieldId, farmId);
  }

  @Post('infrastructure')
  @ApiOperation({ summary: 'Create an infrastructure element' })
  @ApiBody({ schema: { type: 'object' } })
  createInfrastructure(
    @Body() body: any,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.createInfrastructure(request.user.sub, {
      fieldId: body.fieldId,
      farmId: body.farmId,
      elementType: body.elementType,
      name: body.name,
      description: body.description,
      boundaryGeoJson: body.boundaryGeoJson,
      centroidGeoJson: body.centroidGeoJson,
      createdBy: request.user.sub,
    }, request.user.sub);
  }

  // ===================== Spatial Change Detection =====================

  @Get('change-detection')
  @ApiOperation({ summary: 'List spatial change detections' })
  listChangeDetection(
    @Req() request: AuthenticatedRequest,
    @Query('fieldId') fieldId?: string,
  ) {
    return this.dt.listChangeDetection(request.user.sub, fieldId);
  }

  @Post('change-detection')
  @ApiOperation({ summary: 'Record a spatial change detection' })
  @ApiBody({ schema: { type: 'object' } })
  createChangeDetection(
    @Body() body: any,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.createChangeDetection(request.user.sub, {
      fieldId: body.fieldId,
      changeType: body.changeType,
      detectionDate: body.detectionDate,
      beforeImageUrl: body.beforeImageUrl,
      afterImageUrl: body.afterImageUrl,
      changeAreaHectares: body.changeAreaHectares,
      confidence: body.confidence,
      description: body.description,
      metadata: body.metadata,
      createdBy: request.user.sub,
    }, request.user.sub);
  }

  // ===================== Polygon Overlap Detection =====================

  @Post('overlap-detect')
  @ApiOperation({ summary: 'Detect polygon overlaps between fields' })
  detectOverlaps(
    @Req() request: AuthenticatedRequest,
    @Query('fieldId') fieldId?: string,
  ) {
    return this.dt.detectPolygonOverlaps(request.user.sub, fieldId);
  }

  @Get('overlaps')
  @ApiOperation({ summary: 'List detected polygon overlaps' })
  listOverlaps(@Req() request: AuthenticatedRequest) {
    return this.dt.listPolygonOverlaps(request.user.sub);
  }

  @Patch('overlaps/:id/resolve')
  @ApiOperation({ summary: 'Resolve a polygon overlap' })
  @ApiParam({ name: 'id', type: String })
  resolveOverlap(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.resolvePolygonOverlap(id, request.user.sub, request.user.sub);
  }

  // ===================== Simulations =====================

  @Get('simulations')
  @ApiOperation({ summary: 'List digital twin simulations' })
  listSimulations(@Req() request: AuthenticatedRequest) {
    return this.dt.listSimulations(request.user.sub);
  }

  @Get('simulations/:id')
  @ApiOperation({ summary: 'Get a simulation by ID' })
  @ApiParam({ name: 'id', type: String })
  getSimulation(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.getSimulation(id, request.user.sub);
  }

  @Post('simulations')
  @ApiOperation({ summary: 'Run a digital twin simulation' })
  @ApiBody({ schema: { type: 'object' } })
  createSimulation(
    @Body() body: any,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.createSimulation(request.user.sub, {
      fieldId: body.fieldId,
      farmId: body.farmId,
      simulationType: body.simulationType,
      inputParameters: body.inputParameters,
      assumptions: body.assumptions,
      coordinateSystem: body.coordinateSystem,
      accuracyNotes: body.accuracyNotes,
      createdBy: request.user.sub,
    }, request.user.sub);
  }

  @Patch('simulations/:id/approve')
  @ApiOperation({ summary: 'Approve a simulation' })
  @ApiParam({ name: 'id', type: String })
  approveSimulation(
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.approveSimulation(id, request.user.sub, request.user.sub);
  }

  @Patch('simulations/:id/reject')
  @ApiOperation({ summary: 'Reject a simulation' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ schema: { type: 'object', properties: { rejectionReason: { type: 'string' } } } })
  rejectSimulation(
    @Param('id') id: string,
    @Body() body: { rejectionReason?: string },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.rejectSimulation(
      id,
      request.user.sub,
      request.user.sub,
      body.rejectionReason ?? '',
    );
  }

  // ===================== Field History =====================

  @Get('field-history')
  @ApiOperation({ summary: 'List field history records' })
  listFieldHistory(
    @Req() request: AuthenticatedRequest,
    @Query('fieldId') fieldId?: string,
  ) {
    return this.dt.listFieldHistory(request.user.sub, fieldId);
  }

  @Post('field-history')
  @ApiOperation({ summary: 'Record a field history entry' })
  @ApiBody({ schema: { type: 'object' } })
  recordFieldHistory(
    @Body() body: any,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dt.recordFieldHistory(
      request.user.sub,
      body.fieldId,
      body.changeType,
      body.oldValues,
      body.newValues,
      request.user.sub,
    );
  }
}
