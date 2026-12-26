import { BadRequestException, Injectable } from '@nestjs/common';

export type PolygonCoordinates = number[][][];

export type MultiPolygonCoordinates = number[][][][];

export type GeometryCoordinates = PolygonCoordinates | MultiPolygonCoordinates;

const EARTH_RADIUS_METERS = 6_378_137; // WGS84 semi-major axis
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function validateLngLat(lng: number, lat: number): void {
  if (!isFiniteNumber(lng) || !isFiniteNumber(lat)) {
    throw new BadRequestException('Coordinates must be finite numbers');
  }
  if (lng < -180 || lng > 180) {
    throw new BadRequestException('Longitude must be between -180 and 180');
  }
  if (lat < -90 || lat > 90) {
    throw new BadRequestException('Latitude must be between -90 and 90');
  }
}

function validateRing(ring: number[][]): void {
  if (!Array.isArray(ring) || ring.length < 4) {
    throw new BadRequestException('Polygon ring must contain at least 4 coordinate pairs');
  }

  for (const point of ring) {
    if (!Array.isArray(point) || point.length < 2) {
      throw new BadRequestException('Each vertex must contain longitude and latitude');
    }
    validateLngLat(point[0], point[1]);
  }

  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    throw new BadRequestException('Polygon ring must be closed (first and last point must match)');
  }
}

function haversineDistanceMeters(lng1: number, lat1: number, lng2: number, lat2: number): number {
  const lat1Rad = lat1 * DEG_TO_RAD;
  const lat2Rad = lat2 * DEG_TO_RAD;
  const deltaLat = (lat2 - lat1) * DEG_TO_RAD;
  const deltaLng = (lng2 - lng1) * DEG_TO_RAD;

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.sin(deltaLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
}

// Spherical polygon area using the spherical excess algorithm.
// More accurate than planar approximation for large areas.
function sphericalPolygonAreaSqMeters(ring: number[][]): number {
  let area = 0;
  const n = ring.length - 1; // exclude closing point

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const lat1 = ring[i][1] * DEG_TO_RAD;
    const lat2 = ring[j][1] * DEG_TO_RAD;
    const deltaLng = (ring[j][0] - ring[i][0]) * DEG_TO_RAD;

    area +=
      2 *
      Math.atan2(
        Math.sin(deltaLng / 2) *
          (Math.sin(lat1 / 2) * Math.sin(lat2 / 2) +
            Math.cos(lat1 / 2) * Math.cos(lat2 / 2)),
        Math.cos(lat1 / 2) * Math.cos(lat2 / 2) -
          Math.sin(lat1 / 2) * Math.sin(lat2 / 2) * Math.cos(deltaLng / 2),
      );
  }

  // Normalize area to [0, 2*pi] steradians, then convert to sphere surface area
  const normalizedArea = ((area % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const sphereArea = 4 * Math.PI * EARTH_RADIUS_METERS ** 2;
  const polygonArea = (normalizedArea / (4 * Math.PI)) * sphereArea;

  // Return the smaller area (complement if > hemisphere)
  return Math.min(polygonArea, sphereArea - polygonArea);
}

function polygonPerimeterMeters(ring: number[][]): number {
  let total = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [lngA, latA] = ring[i];
    const [lngB, latB] = ring[i + 1];
    total += haversineDistanceMeters(lngA, latA, lngB, latB);
  }
  return total;
}

function validateGeoJsonGeometry(geometry: unknown): void {
  if (!geometry || typeof geometry !== 'object') {
    throw new BadRequestException('Invalid GeoJSON geometry');
  }

  const geo = geometry as { type?: string; coordinates?: unknown };
  if (!geo.type || !geo.coordinates) {
    throw new BadRequestException('GeoJSON geometry must have type and coordinates');
  }

  const validTypes = ['Polygon', 'MultiPolygon'];
  if (!validTypes.includes(geo.type)) {
    throw new BadRequestException(`Unsupported geometry type: ${geo.type}. Expected Polygon or MultiPolygon.`);
  }

  const coords = geo.coordinates;
  if (geo.type === 'Polygon') {
    validatePolygonCoordinates(coords as PolygonCoordinates);
  } else {
    validateMultiPolygonCoordinates(coords as MultiPolygonCoordinates);
  }
}

function validatePolygonCoordinates(coords: unknown): void {
  if (!Array.isArray(coords) || coords.length === 0) {
    throw new BadRequestException('Polygon coordinates must be a non-empty array of rings');
  }

  for (const ring of coords as number[][][]) {
    validateRing(ring);
  }
}

function validateMultiPolygonCoordinates(coords: unknown): void {
  if (!Array.isArray(coords) || coords.length === 0) {
    throw new BadRequestException('MultiPolygon coordinates must be a non-empty array of polygons');
  }

  for (const polygon of coords as PolygonCoordinates[]) {
    if (!Array.isArray(polygon) || polygon.length === 0) {
      throw new BadRequestException('Each polygon in MultiPolygon must have at least one ring');
    }
    for (const ring of polygon) {
      validateRing(ring);
    }
  }
}

@Injectable()
export class GisService {
  validatePolygon(polygon: PolygonCoordinates) {
    validatePolygonCoordinates(polygon);
    const exteriorRing = polygon[0];
    return {
      valid: true,
      ringLength: exteriorRing.length,
      closed: true,
      type: 'Polygon',
    };
  }

  validateMultiPolygon(multiPolygon: MultiPolygonCoordinates) {
    validateMultiPolygonCoordinates(multiPolygon);
    return {
      valid: true,
      polygonCount: multiPolygon.length,
      type: 'MultiPolygon',
    };
  }

  validateGeoJson(geometry: { type: string; coordinates: unknown }) {
    validateGeoJsonGeometry(geometry);
    return {
      valid: true,
      type: geometry.type,
    };
  }

  calculateAreaSqMeters(polygon: PolygonCoordinates) {
    validatePolygonCoordinates(polygon);
    const exteriorRing = polygon[0];
    return sphericalPolygonAreaSqMeters(exteriorRing);
  }

  calculateMultiPolygonAreaSqMeters(multiPolygon: MultiPolygonCoordinates) {
    validateMultiPolygonCoordinates(multiPolygon);
    let totalArea = 0;
    for (const polygon of multiPolygon) {
      totalArea += sphericalPolygonAreaSqMeters(polygon[0]);
    }
    return totalArea;
  }

  calculatePerimeterMeters(polygon: PolygonCoordinates) {
    validatePolygonCoordinates(polygon);
    const exteriorRing = polygon[0];
    return polygonPerimeterMeters(exteriorRing);
  }

  calculateMultiPolygonPerimeterMeters(multiPolygon: MultiPolygonCoordinates) {
    validateMultiPolygonCoordinates(multiPolygon);
    let totalPerimeter = 0;
    for (const polygon of multiPolygon) {
      totalPerimeter += polygonPerimeterMeters(polygon[0]);
    }
    return totalPerimeter;
  }

  calculateCentroid(polygon: PolygonCoordinates) {
    validatePolygonCoordinates(polygon);
    const ring = polygon[0];
    const n = ring.length - 1;

    let sumX = 0;
    let sumY = 0;
    let sumZ = 0;

    for (let i = 0; i < n; i++) {
      const lat1 = ring[i][1] * DEG_TO_RAD;
      const lng1 = ring[i][0] * DEG_TO_RAD;
      const lat2 = ring[(i + 1) % n][1] * DEG_TO_RAD;
      const lng2 = ring[(i + 1) % n][0] * DEG_TO_RAD;

      const x1 = Math.cos(lat1) * Math.cos(lng1);
      const y1 = Math.cos(lat1) * Math.sin(lng1);
      const z1 = Math.sin(lat1);

      const x2 = Math.cos(lat2) * Math.cos(lng2);
      const y2 = Math.cos(lat2) * Math.sin(lng2);
      const z2 = Math.sin(lat2);

      const cross =
        x1 * y2 - y1 * x2 +
        y1 * z2 - z1 * y2 +
        z1 * x2 - x1 * y2;

      sumX += (x1 + x2) * cross;
      sumY += (y1 + y2) * cross;
      sumZ += (z1 + z2) * cross;
    }

    const lon = Math.atan2(sumY, sumX);
    const hyp = Math.sqrt(sumX * sumX + sumY * sumY);
    const lat = Math.atan2(sumZ, hyp);

    return {
      longitude: lon * RAD_TO_DEG,
      latitude: lat * RAD_TO_DEG,
    };
  }

  convertLatLngToMeters(point: [number, number]) {
    const [longitude, latitude] = point;
    validateLngLat(longitude, latitude);
    return {
      x: longitude * 111_320,
      y: latitude * 111_320,
    };
  }
}
