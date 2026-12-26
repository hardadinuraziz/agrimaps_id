import { describe, expect, it } from 'vitest';
import { GisService } from './gis.service.js';

describe('GisService', () => {
  const service = new GisService();

  const validPolygon = [
    [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 0],
      [0, 0],
    ],
  ];

  const validMultiPolygon = [
    [
      [
        [0, 0],
        [0, 1],
        [1, 1],
        [1, 0],
        [0, 0],
      ],
    ],
    [
      [
        [10, 10],
        [10, 11],
        [11, 11],
        [11, 10],
        [10, 10],
      ],
    ],
  ];

  describe('validatePolygon', () => {
    it('accepts a closed polygon', () => {
      expect(service.validatePolygon(validPolygon).valid).toBe(true);
    });

    it('rejects an open polygon ring', () => {
      const openPolygon = [[[0, 0], [0, 1], [1, 1], [1, 0]]];
      expect(() => service.validatePolygon(openPolygon)).toThrow(
        'Polygon ring must be closed',
      );
    });

    it('rejects coordinates out of range', () => {
      const invalid = [[[200, 0], [200, 1], [201, 1], [201, 0], [200, 0]]];
      expect(() => service.validatePolygon(invalid)).toThrow(
        'Longitude must be between -180 and 180',
      );
    });

    it('rejects invalid latitude', () => {
      const invalid = [[[0, 100], [0, 101], [1, 101], [1, 100], [0, 100]]];
      expect(() => service.validatePolygon(invalid)).toThrow(
        'Latitude must be between -90 and 90',
      );
    });
  });

  describe('validateMultiPolygon', () => {
    it('accepts a valid MultiPolygon', () => {
      expect(service.validateMultiPolygon(validMultiPolygon).valid).toBe(true);
    });

    it('rejects empty MultiPolygon', () => {
      expect(() => service.validateMultiPolygon([])).toThrow(
        'MultiPolygon coordinates must be a non-empty array of polygons',
      );
    });
  });

  describe('validateGeoJson', () => {
    it('accepts valid Polygon GeoJSON', () => {
      const result = service.validateGeoJson({
        type: 'Polygon',
        coordinates: validPolygon,
      });
      expect(result.valid).toBe(true);
      expect(result.type).toBe('Polygon');
    });

    it('accepts valid MultiPolygon GeoJSON', () => {
      const result = service.validateGeoJson({
        type: 'MultiPolygon',
        coordinates: validMultiPolygon,
      });
      expect(result.valid).toBe(true);
      expect(result.type).toBe('MultiPolygon');
    });

    it('rejects unsupported geometry type', () => {
      expect(() =>
        service.validateGeoJson({ type: 'Point', coordinates: [0, 0] }),
      ).toThrow('Unsupported geometry type');
    });
  });

  describe('calculateAreaSqMeters', () => {
    it('calculates positive area for a valid polygon', () => {
      const area = service.calculateAreaSqMeters(validPolygon);
      expect(area).toBeGreaterThan(0);
    });

    it('calculates area for MultiPolygon', () => {
      const area = service.calculateMultiPolygonAreaSqMeters(validMultiPolygon);
      expect(area).toBeGreaterThan(0);
    });
  });

  describe('calculatePerimeterMeters', () => {
    it('calculates positive perimeter for a valid polygon', () => {
      const perimeter = service.calculatePerimeterMeters(validPolygon);
      expect(perimeter).toBeGreaterThan(0);
    });

    it('calculates perimeter for MultiPolygon', () => {
      const perimeter = service.calculateMultiPolygonPerimeterMeters(
        validMultiPolygon,
      );
      expect(perimeter).toBeGreaterThan(0);
    });
  });

  describe('calculateCentroid', () => {
    it('calculates a centroid for a valid polygon', () => {
      const centroid = service.calculateCentroid(validPolygon);
      expect(centroid.longitude).toBeGreaterThanOrEqual(-180);
      expect(centroid.longitude).toBeLessThanOrEqual(180);
      expect(centroid.latitude).toBeGreaterThanOrEqual(-90);
      expect(centroid.latitude).toBeLessThanOrEqual(90);
    });
  });
});
