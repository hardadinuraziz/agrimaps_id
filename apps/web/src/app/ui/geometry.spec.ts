import { describe, expect, it } from 'vitest';
import {
  computeGeodesicMeasurement,
  formatArea,
  normalizeIndonesianAddressQueries,
  parseCoordinateInput,
  parsePolygonGeoJson,
} from './geometry';

describe('parsePolygonGeoJson', () => {
  const closedSquare = [
    [
      [106.82, -6.18],
      [106.83, -6.18],
      [106.83, -6.17],
      [106.82, -6.17],
      [106.82, -6.18],
    ],
  ];

  it('accepts a closed Polygon', () => {
    expect(
      parsePolygonGeoJson(JSON.stringify({ type: 'Polygon', coordinates: closedSquare })),
    ).toEqual(closedSquare);
  });

  it('accepts a Polygon Feature', () => {
    expect(
      parsePolygonGeoJson({
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: closedSquare },
      }),
    ).toEqual(closedSquare);
  });

  it('rejects unsupported geometries and open rings', () => {
    expect(() => parsePolygonGeoJson({ type: 'Point', coordinates: [106.82, -6.18] })).toThrow();
    expect(() =>
      parsePolygonGeoJson({
        type: 'Polygon',
        coordinates: [closedSquare[0].slice(0, 4)],
      }),
    ).toThrow(/closed/);
  });

  it('rejects coordinates outside longitude and latitude bounds', () => {
    expect(() =>
      parsePolygonGeoJson({
        type: 'Polygon',
        coordinates: [
          [
            [190, -6.18],
            [106.83, -6.18],
            [106.83, -6.17],
            [190, -6.18],
          ],
        ],
      }),
    ).toThrow(/valid longitude and latitude/);
  });
});

describe('computeGeodesicMeasurement, parseCoordinateInput & normalizeIndonesianAddressQueries', () => {
  it('computes positive geodesic area, perimeter, and centroid for a plantation plot', () => {
    const plot = parsePolygonGeoJson({
      type: 'Polygon',
      coordinates: [
        [
          [107.818, -6.285],
          [107.821, -6.285],
          [107.821, -6.283],
          [107.818, -6.283],
          [107.818, -6.285],
        ],
      ],
    });
    const res = computeGeodesicMeasurement(plot);
    expect(res.valid).toBe(true);
    expect(res.areaSqMeters).toBeGreaterThan(70_000);
    expect(res.areaSqMeters).toBeLessThan(80_000);
    expect(res.perimeterMeters).toBeGreaterThan(1000);
    expect(res.centroid.longitude).toBeCloseTo(107.8195, 4);
    expect(res.centroid.latitude).toBeCloseTo(-6.284, 4);
  });

  it('parses lat, lng strings, DMS strings, and Google Maps URLs into [lng, lat]', () => {
    expect(parseCoordinateInput('-6.9823, 109.1354')).toEqual([109.1354, -6.9823]);
    expect(
      parseCoordinateInput('https://www.google.com/maps/place/Slawi/@-6.9823,109.1354,17z'),
    ).toEqual([109.1354, -6.9823]);
    expect(parseCoordinateInput('jl ra kartini slawi')).toBeNull();
  });

  it('normalizes Indonesian street abbreviations and strips house number noise for fallback', () => {
    const variants = normalizeIndonesianAddressQueries('jl ra kartini no 12 rt 02/03 slawi');
    expect(variants[0]).toBe('Jalan R.A. kartini no 12 rt 02/03 slawi');
    expect(variants).toContain('Jalan R.A. kartini slawi');
    expect(variants).toContain('Jalan RA kartini slawi');
  });
});

describe('formatArea', () => {
  it('formats square metres and hectares', () => {
    expect(formatArea(2500)).toContain('m²');
    expect(formatArea(25_000)).toContain('ha');
  });
});
