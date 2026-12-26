import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { GisService, type MultiPolygonCoordinates } from './gis.service.js';
import { AdvancedGisService } from './advanced-gis.service.js';

@ApiTags('GIS')
@Controller('gis')
@UseGuards(JwtAuthGuard)
export class GisController {
  constructor(
    private readonly gisService: GisService,
    private readonly advancedGis: AdvancedGisService,
  ) {}

  @Post('validate')
  @ApiOperation({ summary: 'Validate polygon or multipolygon geometry' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['type', 'coordinates'],
      properties: {
        type: { type: 'string', enum: ['Polygon', 'MultiPolygon'] },
        coordinates: { type: 'array' },
      },
    },
  })
  validate(@Body() body: { type: string; coordinates: unknown }) {
    return this.gisService.validateGeoJson(body);
  }

  @Post('area')
  @ApiOperation({ summary: 'Calculate polygon or multipolygon area and perimeter' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['type', 'coordinates'],
      properties: {
        type: { type: 'string', enum: ['Polygon', 'MultiPolygon'] },
        coordinates: { type: 'array' },
      },
    },
  })
  calculateArea(@Body() body: { type: string; coordinates: unknown }) {
    if (body.type === 'MultiPolygon') {
      const coords = body.coordinates as MultiPolygonCoordinates;
      return {
        areaSqMeters: this.gisService.calculateMultiPolygonAreaSqMeters(coords),
        perimeterMeters: this.gisService.calculateMultiPolygonPerimeterMeters(coords),
      };
    }
    const coords = body.coordinates as Parameters<typeof this.gisService.calculateAreaSqMeters>[0];
    return {
      areaSqMeters: this.gisService.calculateAreaSqMeters(coords),
      perimeterMeters: this.gisService.calculatePerimeterMeters(coords),
      centroid: this.gisService.calculateCentroid(coords),
    };
  }

  // ===== Advanced GIS: field boundaries, GeoJSON, tile providers =====

  @Post('validate-boundary')
  @ApiOperation({ summary: 'Validate a boundary and return area/perimeter/centroid' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['type', 'coordinates'],
      properties: {
        type: { type: 'string', enum: ['Polygon', 'MultiPolygon'] },
        coordinates: { type: 'array' },
      },
    },
  })
  validateBoundary(@Body() body: { type: 'Polygon' | 'MultiPolygon'; coordinates: any }) {
    return this.advancedGis.validateBoundary(body);
  }

  @Post('fields/:fieldId/boundary')
  @ApiOperation({ summary: 'Save a field boundary and compute its area/perimeter' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['type', 'coordinates'],
      properties: {
        type: { type: 'string', enum: ['Polygon', 'MultiPolygon'] },
        coordinates: { type: 'array' },
      },
    },
  })
  saveFieldBoundary(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
    @Body() body: { type: 'Polygon' | 'MultiPolygon'; coordinates: any },
  ) {
    return this.advancedGis.saveFieldBoundary(fieldId, body, request.user.sub);
  }

  @Get('fields/:fieldId/geojson')
  @ApiOperation({ summary: 'Export a field as a GeoJSON Feature' })
  exportFieldGeoJSON(
    @Req() request: AuthenticatedRequest,
    @Param('fieldId') fieldId: string,
  ) {
    return this.advancedGis.exportFieldGeoJSON(fieldId, request.user.sub);
  }

  @Get('farms/:farmId/geojson')
  @ApiOperation({ summary: 'Export all field boundaries of a farm as a GeoJSON FeatureCollection' })
  exportFarmGeoJSON(
    @Req() request: AuthenticatedRequest,
    @Param('farmId') farmId: string,
  ) {
    return this.advancedGis.exportFarmGeoJSON(farmId, request.user.sub);
  }

  @Get('tile-providers')
  @ApiOperation({ summary: 'List available map tile providers (raster/satellite/terrain)' })
  getTileProviders() {
    return this.advancedGis.getTileProviders();
  }

  @Get('tile-providers/:id')
  @ApiOperation({ summary: 'Get a map tile provider configuration by id' })
  getTileProvider(@Param('id') id: string) {
    return this.advancedGis.getTileProvider(id);
  }
}
