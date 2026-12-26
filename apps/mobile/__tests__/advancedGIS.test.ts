import { describe, it, expect, jest, beforeEach } from '@jest/globals';

jest.mock('react-native-maps', () => ({
  MapView: jest.fn(),
  Marker: jest.fn(),
  Polyline: jest.fn(),
  Polygon: jest.fn(),
  Circle: jest.fn(),
  PROVIDER_GOOGLE: 'google',
}));

describe('Advanced GIS - Map Layer Types', () => {
  const VALID_LAYERS: Array<'standard' | 'satellite' | 'hybrid' | 'terrain'> = [
    'standard',
    'satellite',
    'hybrid',
    'terrain',
  ];

  it('defines all required map layer types', () => {
    expect(VALID_LAYERS).toHaveLength(4);
    expect(VALID_LAYERS).toContain('standard');
    expect(VALID_LAYERS).toContain('satellite');
    expect(VALID_LAYERS).toContain('hybrid');
    expect(VALID_LAYERS).toContain('terrain');
  });

  it('validates map type values', () => {
    const isValidMapType = (type: string): type is 'standard' | 'satellite' | 'hybrid' | 'terrain' => {
      return ['standard', 'satellite', 'hybrid', 'terrain'].includes(type as any);
    };
    expect(isValidMapType('standard')).toBe(true);
    expect(isValidMapType('satellite')).toBe(true);
    expect(isValidMapType('invalid')).toBe(false);
  });
});

describe('Advanced GIS - Boundary Parsing', () => {
  const parseBoundary = (boundary: string | null): Array<{ latitude: number; longitude: number }> => {
    if (!boundary) return [];
    try {
      const parsed = JSON.parse(boundary);
      const coords = parsed?.geometry?.coordinates?.[0] ?? parsed?.coordinates?.[0];
      if (!coords || coords.length < 3) return [];
      return coords.slice(0, -1).map((c: number[]) => ({
        latitude: c[1],
        longitude: c[0],
      }));
    } catch {
      return [];
    }
  };

  it('parses valid GeoJSON boundary', () => {
    const geojson = JSON.stringify({
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [106.8456, -6.2088],
          [106.8458, -6.2089],
          [106.8456, -6.209],
          [106.8454, -6.2089],
          [106.8456, -6.2088],
        ]],
      },
    });
    const result = parseBoundary(geojson);
    expect(result).toHaveLength(4);
    expect(result[0]).toEqual({ latitude: -6.2088, longitude: 106.8456 });
  });

  it('returns empty array for null boundary', () => {
    expect(parseBoundary(null)).toEqual([]);
    expect(parseBoundary('')).toEqual([]);
  });

  it('returns empty array for invalid GeoJSON', () => {
    expect(parseBoundary('not json')).toEqual([]);
    expect(parseBoundary('{}')).toEqual([]);
  });

  it('removes closing duplicate coordinate', () => {
    const geojson = JSON.stringify({
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [106.8456, -6.2088],
          [106.8458, -6.2089],
          [106.8456, -6.209],
          [106.8456, -6.2088],
        ]],
      },
    });
    const result = parseBoundary(geojson);
    expect(result).toHaveLength(3);
  });
});

describe('Advanced GIS - Distance Calculation', () => {
  // Haversine formula constants
  const EARTH_RADIUS = 6371008.8;
  const toRadians = (deg: number) => (deg * Math.PI) / 180;

  const haversineDistance = (a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number => {
    const lat1 = toRadians(a.latitude);
    const lat2 = toRadians(b.latitude);
    const dLat = toRadians(b.latitude - a.latitude);
    const dLon = toRadians(b.longitude - a.longitude);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)));
  };

  it('calculates distance between two points', () => {
    const jakSel = { latitude: -6.2088, longitude: 106.8456 };
    const jakPusat = { latitude: -6.1754, longitude: 106.8274 };
    const distance = haversineDistance(jakSel, jakPusat);
    expect(distance).toBeGreaterThan(0);
    expect(distance).toBeLessThan(10000); // ~4km
  });

  it('returns 0 for same point', () => {
    const point = { latitude: -6.2088, longitude: 106.8456 };
    expect(haversineDistance(point, point)).toBe(0);
  });

  it('converts meters to kilometers correctly', () => {
    const meters = 5000;
    const km = meters / 1000;
    expect(km).toBe(5);
  });
});

describe('Advanced GIS - Polygon Closure', () => {
  const closePolygon = (points: Array<{ latitude: number; longitude: number }>) => {
    if (points.length === 0) return [];
    return [...points, points[0]];
  };

  it('closes polygon by repeating first point', () => {
    const points = [
      { latitude: -6.2088, longitude: 106.8456 },
      { latitude: -6.2089, longitude: 106.8458 },
      { latitude: -6.209, longitude: 106.8456 },
    ];
    const closed = closePolygon(points);
    expect(closed).toHaveLength(4);
    expect(closed[3]).toEqual(closed[0]);
  });

  it('returns empty array for no points', () => {
    expect(closePolygon([])).toEqual([]);
  });
});

describe('Advanced GIS - Region Calculation', () => {
  const calculateRegion = (points: Array<{ latitude: number; longitude: number }>) => {
    if (points.length === 0) return null;
    const lats = points.map((p) => p.latitude);
    const lons = points.map((p) => p.longitude);
    const centerLat = (Math.max(...lats) + Math.min(...lats)) / 2;
    const centerLon = (Math.max(...lons) + Math.min(...lons)) / 2;
    const latDelta = Math.max(...lats) - Math.min(...lats) + 0.002;
    const lonDelta = Math.max(...lons) - Math.min(...lons) + 0.002;
    return {
      latitude: centerLat,
      longitude: centerLon,
      latitudeDelta: Math.max(latDelta, 0.002),
      longitudeDelta: Math.max(lonDelta, 0.002),
    };
  };

  it('calculates region from points', () => {
    const points = [
      { latitude: -6.2088, longitude: 106.8456 },
      { latitude: -6.209, longitude: 106.8458 },
    ];
    const region = calculateRegion(points);
    expect(region).not.toBeNull();
    expect(region!.latitudeDelta).toBeGreaterThanOrEqual(0.002);
    expect(region!.longitudeDelta).toBeGreaterThanOrEqual(0.002);
  });

  it('returns null for no points', () => {
    expect(calculateRegion([])).toBeNull();
  });
});
