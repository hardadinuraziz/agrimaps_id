import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdvancedGisService } from './advanced-gis.service.js';
import { GisService } from './gis.service.js';

describe('AdvancedGisService', () => {
  let service: AdvancedGisService;
  let prisma: any;
  let access: { requireMembership: ReturnType<typeof vi.fn> };
  const gis = new GisService();

  beforeEach(() => {
    prisma = {
      field: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      farm: {
        findUnique: vi.fn(),
      },
    };
    access = {
      requireMembership: vi
        .fn()
        .mockResolvedValue({ role: 'MEMBER', userId: 'user_1' }),
    };
    service = new AdvancedGisService(prisma, gis, access as never);
  });

  const closedSquare: number[][][] = [
    [
      [0, 0],
      [0, 0.01],
      [0.01, 0.01],
      [0.01, 0],
      [0, 0],
    ],
  ];

  describe('validateBoundary', () => {
    it('returns area, perimeter, and centroid for a valid polygon', async () => {
      const result = await service.validateBoundary({
        type: 'Polygon',
        coordinates: closedSquare,
      });

      expect(result.valid).toBe(true);
      expect(result.areaHectares).toBeGreaterThan(0);
      expect(result.perimeterMeters).toBeGreaterThan(0);
      expect(result.centroid).not.toBeNull();
    });

    it('throws on an unclosed ring', async () => {
      await expect(
        service.validateBoundary({
          type: 'Polygon',
          coordinates: [[[0, 0], [0, 1], [1, 1], [1, 0]]],
        }),
      ).rejects.toThrow();
    });
  });

  describe('saveFieldBoundary', () => {
    it('saves the boundary and computed area/perimeter', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        farm: { organizationId: 'org_1' },
      });
      prisma.field.update.mockResolvedValue({ id: 'field_1' });

      await service.saveFieldBoundary(
        'field_1',
        { type: 'Polygon', coordinates: closedSquare },
        'user_1',
      );

      expect(access.requireMembership).toHaveBeenCalledWith('org_1', 'user_1');
      const updateArg = prisma.field.update.mock.calls[0][0];
      expect(updateArg.where.id).toBe('field_1');
      expect(updateArg.data.areaHectares).toBeGreaterThan(0);
      expect(typeof updateArg.data.boundaryGeoJson).toBe('string');
    });

    it('throws NotFoundException when the field does not exist', async () => {
      prisma.field.findUnique.mockResolvedValue(null);

      await expect(
        service.saveFieldBoundary(
          'missing',
          { type: 'Polygon', coordinates: closedSquare },
          'user_1',
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('exportFieldGeoJSON', () => {
    it('returns a GeoJSON Feature with parsed geometry', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'North Field',
        fieldCode: 'NF-01',
        cropType: 'rice',
        status: 'ACTIVE',
        areaHectares: 1.5,
        perimeterMeters: 400,
        boundaryGeoJson: JSON.stringify({ type: 'Polygon', coordinates: closedSquare }),
        farm: { organizationId: 'org_1' },
      });

      const feature = await service.exportFieldGeoJSON('field_1', 'user_1');

      expect(feature.type).toBe('Feature');
      expect(feature.properties.name).toBe('North Field');
      expect(feature.geometry).toEqual({
        type: 'Polygon',
        coordinates: closedSquare,
      });
    });

    it('returns null geometry when no boundary is stored', async () => {
      prisma.field.findUnique.mockResolvedValue({
        id: 'field_1',
        name: 'Empty Field',
        fieldCode: null,
        cropType: null,
        status: 'ACTIVE',
        areaHectares: null,
        perimeterMeters: null,
        boundaryGeoJson: null,
        farm: { organizationId: 'org_1' },
      });

      const feature = await service.exportFieldGeoJSON('field_1', 'user_1');
      expect(feature.geometry).toBeNull();
    });
  });

  describe('tile providers', () => {
    it('lists tile providers', () => {
      const providers = service.getTileProviders();
      expect(providers.length).toBeGreaterThan(0);
      expect(providers[0]).toHaveProperty('url');
      expect(providers[0]).toHaveProperty('attribution');
    });

    it('returns a provider by id', () => {
      const provider = service.getTileProvider('osm');
      expect(provider.id).toBe('osm');
      expect(provider.type).toBe('raster');
    });

    it('throws on an unknown provider id', () => {
      expect(() => service.getTileProvider('unknown')).toThrow(
        BadRequestException,
      );
    });
  });
});