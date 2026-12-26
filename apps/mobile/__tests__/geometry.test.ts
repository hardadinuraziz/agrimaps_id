import {
  haversineDistance,
  computeArea,
  computePerimeter,
  computeCentroid,
  pointInPolygon,
  measurePolygon,
} from '../src/services/geometry';

describe('geometry', () => {
  test('haversineDistance between identical points is zero', () => {
    const p = { latitude: -6.2088, longitude: 106.8456 };
    expect(haversineDistance(p, p)).toBe(0);
  });

  test('haversineDistance Jakarta to Bogor is roughly 40-60km', () => {
    const jakarta = { latitude: -6.2088, longitude: 106.8456 };
    const bogor = { latitude: -6.5950, longitude: 106.8166 };
    const d = haversineDistance(jakarta, bogor);
    expect(d).toBeGreaterThan(40000);
    expect(d).toBeLessThan(60000);
  });

  test('computePerimeter of a triangle sums the edges', () => {
    const triangle = [
      { latitude: -6.2, longitude: 106.8 },
      { latitude: -6.2, longitude: 106.81 },
      { latitude: -6.21, longitude: 106.805 },
    ];
    const perimeter = computePerimeter(triangle);
    expect(perimeter).toBeGreaterThan(0);
  });

  test('computeArea of a triangle is positive', () => {
    const triangle = [
      { latitude: -6.2, longitude: 106.8 },
      { latitude: -6.2, longitude: 106.81 },
      { latitude: -6.21, longitude: 106.805 },
    ];
    const area = computeArea(triangle);
    expect(area).toBeGreaterThan(0);
  });

  test('computeCentroid returns average of vertices', () => {
    const triangle = [
      { latitude: 0, longitude: 0 },
      { latitude: 0, longitude: 3 },
      { latitude: 3, longitude: 0 },
    ];
    const centroid = computeCentroid(triangle);
    expect(centroid.latitude).toBeCloseTo(1, 5);
    expect(centroid.longitude).toBeCloseTo(1, 5);
  });

  test('pointInPolygon detects inside and outside points', () => {
    const square = [
      { latitude: 0, longitude: 0 },
      { latitude: 0, longitude: 10 },
      { latitude: 10, longitude: 10 },
      { latitude: 10, longitude: 0 },
    ];
    expect(pointInPolygon({ latitude: 5, longitude: 5 }, square)).toBe(true);
    expect(pointInPolygon({ latitude: 20, longitude: 20 }, square)).toBe(
      false,
    );
  });

  test('measurePolygon returns area, perimeter, and centroid', () => {
    const square = [
      { latitude: 0, longitude: 0 },
      { latitude: 0, longitude: 0.01 },
      { latitude: 0.01, longitude: 0.01 },
      { latitude: 0.01, longitude: 0 },
    ];
    const result = measurePolygon(square);
    expect(result.areaHectares).toBeGreaterThan(0);
    expect(result.perimeterMeters).toBeGreaterThan(0);
    expect(result.centroid.latitude).toBeCloseTo(0.005, 3);
    expect(result.isApproximation).toBe(false);
  });

  test('degenerate polygon (less than 3 points) yields zero area', () => {
    const line = [
      { latitude: 0, longitude: 0 },
      { latitude: 0, longitude: 1 },
    ];
    expect(computeArea(line)).toBe(0);
  });
});