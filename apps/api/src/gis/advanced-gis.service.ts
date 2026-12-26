import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { GisService } from '../gis/gis.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';

export interface ImportBoundaryDto {
  type: 'Polygon' | 'MultiPolygon';
  coordinates: number[][][] | number[][][][];
}

export interface TileProviderConfig {
  id: string;
  name: string;
  url: string;
  attribution: string;
  maxZoom: number;
  type: 'raster' | 'vector';
}

const TILE_PROVIDERS: TileProviderConfig[] = [
  {
    id: 'osm',
    name: 'OpenStreetMap',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '© OpenStreetMap contributors',
    maxZoom: 19,
    type: 'raster',
  },
  {
    id: 'osm-hot',
    name: 'OpenStreetMap HOT',
    url: 'https://a.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
    attribution:
      '© OpenStreetMap contributors, Tiles style by Humanitarian OpenStreetMap Team',
    maxZoom: 19,
    type: 'raster',
  },
  {
    id: 'esri-satellite',
    name: 'Esri World Imagery (Satellite)',
    url:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics',
    maxZoom: 19,
    type: 'raster',
  },
  {
    id: 'opentopo',
    name: 'OpenTopoMap (Terrain)',
    url: 'https://a.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution:
      '© OpenStreetMap contributors, SRTM | Map style: © OpenTopoMap (CC-BY-SA)',
    maxZoom: 17,
    type: 'raster',
  },
];

@Injectable()
export class AdvancedGisService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gis: GisService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async saveFieldBoundary(
    fieldId: string,
    geometry: ImportBoundaryDto,
    userId: string,
  ) {
    const field = await this.prisma.field.findUnique({
      where: { id: fieldId },
      include: { farm: true },
    });

    if (!field) {
      throw new NotFoundException('Field not found.');
    }

    await this.organizationAccess.requireMembership(
      field.farm.organizationId,
      userId,
    );

    this.gis.validateGeoJson({
      type: geometry.type,
      coordinates: geometry.coordinates,
    });

    let areaSqMeters = 0;
    let perimeterMeters = 0;

    if (geometry.type === 'Polygon') {
      areaSqMeters = this.gis.calculateAreaSqMeters(
        geometry.coordinates as number[][][],
      );
      perimeterMeters = this.gis.calculatePerimeterMeters(
        geometry.coordinates as number[][][],
      );
    } else {
      areaSqMeters = this.gis.calculateMultiPolygonAreaSqMeters(
        geometry.coordinates as number[][][][],
      );
      perimeterMeters = this.gis.calculateMultiPolygonPerimeterMeters(
        geometry.coordinates as number[][][][],
      );
    }

    const areaHectares = areaSqMeters / 10000;

    return this.prisma.field.update({
      where: { id: fieldId },
      data: {
        boundaryGeoJson: JSON.stringify({
          type: geometry.type,
          coordinates: geometry.coordinates,
        }),
        areaHectares: Math.round(areaHectares * 10000) / 10000,
        perimeterMeters: Math.round(perimeterMeters * 100) / 100,
      },
    });
  }

  async exportFieldGeoJSON(fieldId: string, userId: string) {
    const field = await this.prisma.field.findUnique({
      where: { id: fieldId },
      include: { farm: true },
    });

    if (!field) {
      throw new NotFoundException('Field not found.');
    }

    await this.organizationAccess.requireMembership(
      field.farm.organizationId,
      userId,
    );

    let geometry = null;
    if (field.boundaryGeoJson) {
      try {
        geometry = JSON.parse(field.boundaryGeoJson);
      } catch {
        geometry = null;
      }
    }

    return {
      type: 'Feature',
      properties: {
        id: field.id,
        name: field.name,
        fieldCode: field.fieldCode,
        cropType: field.cropType,
        status: field.status,
        areaHectares: field.areaHectares,
        perimeterMeters: field.perimeterMeters,
      },
      geometry: geometry ?? null,
    };
  }

  async exportFarmGeoJSON(farmId: string, userId: string) {
    const farm = await this.prisma.farm.findUnique({
      where: { id: farmId },
      include: {
        fields: true,
        organization: true,
      },
    });

    if (!farm) {
      throw new NotFoundException('Farm not found.');
    }

    await this.organizationAccess.requireMembership(
      farm.organizationId,
      userId,
    );

    const features = farm.fields
      .filter((f: any) => f.boundaryGeoJson)
      .map((f: any) => {
        let geometry = null;
        try {
          geometry = JSON.parse(f.boundaryGeoJson);
        } catch {
          geometry = null;
        }
        return {
          type: 'Feature',
          properties: {
            id: f.id,
            name: f.name,
            fieldCode: f.fieldCode,
            cropType: f.cropType,
            status: f.status,
            areaHectares: f.areaHectares,
            perimeterMeters: f.perimeterMeters,
          },
          geometry,
        };
      });

    return {
      type: 'FeatureCollection',
      features,
    };
  }

  getTileProviders(): TileProviderConfig[] {
    return TILE_PROVIDERS;
  }

  getTileProvider(id: string): TileProviderConfig {
    const provider = TILE_PROVIDERS.find((p) => p.id === id);
    if (!provider) {
      throw new BadRequestException(`Unknown tile provider: ${id}`);
    }
    return provider;
  }

  async validateBoundary(geometry: ImportBoundaryDto) {
    this.gis.validateGeoJson({
      type: geometry.type,
      coordinates: geometry.coordinates,
    });

    let areaSqMeters = 0;
    let perimeterMeters = 0;
    let centroid = null;

    if (geometry.type === 'Polygon') {
      const polygon = geometry.coordinates as number[][][];
      areaSqMeters = this.gis.calculateAreaSqMeters(polygon);
      perimeterMeters = this.gis.calculatePerimeterMeters(polygon);
      centroid = this.gis.calculateCentroid(polygon);
    } else {
      const multi = geometry.coordinates as number[][][][];
      areaSqMeters = this.gis.calculateMultiPolygonAreaSqMeters(multi);
      perimeterMeters = this.gis.calculateMultiPolygonPerimeterMeters(multi);
    }

    return {
      valid: true,
      areaHectares: Math.round((areaSqMeters / 10000) * 10000) / 10000,
      perimeterMeters: Math.round(perimeterMeters * 100) / 100,
      centroid,
      type: geometry.type,
    };
  }
}