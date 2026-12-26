import type { LatLng, Polygon, MeasurementResult } from '../types/navigation';

// WGS84 ellipsoid constants
const WGS84_A = 6378137.0; // semi-major axis (meters)
const WGS84_F = 1 / 298.257223563; // flattening
const WGS84_B = WGS84_A * (1 - WGS84_F); // semi-minor axis

const EARTH_RADIUS = 6371008.8; // mean radius (meters)
const M_PER_DEG_LAT = 111132.92;
const M_PER_DEG_LON = 111412.84 * Math.cos((0 * Math.PI) / 180);

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Compute geodesic distance between two points using the Haversine formula.
 * Returns distance in meters.
 */
export function haversineDistance(a: LatLng, b: LatLng): number {
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);

  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;

  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Compute polygon perimeter (sum of segment distances, including closing edge).
 */
export function computePerimeter(polygon: Polygon): number {
  if (polygon.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    total += haversineDistance(a, b);
  }
  return total;
}

/**
 * Compute spherical polygon area using the spherical excess formula.
 * Returns area in square meters.
 */
export function computeArea(polygon: Polygon): number {
  if (polygon.length < 3) return 0;

  const R = EARTH_RADIUS;
  let area = 0;

  for (let i = 0; i < polygon.length; i++) {
    const p1 = polygon[i];
    const p2 = polygon[(i + 1) % polygon.length];

    const lat1 = toRadians(p1.latitude);
    const lat2 = toRadians(p2.latitude);
    const dLon = toRadians(p2.longitude - p1.longitude);

    area += (dLon * (2 + Math.sin(lat1) + Math.sin(lat2)));
  }

  area = (area * R * R) / 2;
  return Math.abs(area);
}

/**
 * Compute the centroid of a polygon (simple average of vertices).
 */
export function computeCentroid(polygon: Polygon): LatLng {
  if (polygon.length === 0) {
    return { latitude: 0, longitude: 0 };
  }
  let latSum = 0;
  let lonSum = 0;
  for (const p of polygon) {
    latSum += p.latitude;
    lonSum += p.longitude;
  }
  return {
    latitude: latSum / polygon.length,
    longitude: lonSum / polygon.length,
  };
}

/**
 * Determine whether a point lies inside a polygon (ray casting algorithm).
 */
export function pointInPolygon(point: LatLng, polygon: Polygon): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].longitude;
    const yi = polygon[i].latitude;
    const xj = polygon[j].longitude;
    const yj = polygon[j].latitude;

    const intersect =
      yi > point.latitude !== yj > point.latitude &&
      point.longitude < ((xj - xi) * (point.latitude - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Convert a polygon to a WGS84 GeoJSON Polygon geometry.
 */
export function toGeoJSONPolygon(polygon: Polygon) {
  return {
    type: 'Polygon' as const,
    coordinates: [
      [...polygon.map((p) => [p.longitude, p.latitude])],
    ],
  };
}

/**
 * Full field measurement combining area, perimeter, and centroid.
 */
export function measurePolygon(polygon: Polygon): MeasurementResult {
  const areaM2 = computeArea(polygon);
  const perimeterM = computePerimeter(polygon);
  const centroid = computeCentroid(polygon);

  return {
    areaHectares: areaM2 / 10000,
    perimeterMeters: perimeterM,
    centroid,
    geodesicArea: areaM2,
    isApproximation: false,
  };
}
