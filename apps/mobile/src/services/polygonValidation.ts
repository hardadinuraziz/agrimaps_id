import type { LatLng, Polygon } from '../types/navigation';

/**
 * Check if two line segments intersect (proper or improper).
 */
function segmentsIntersect(a1: LatLng, a2: LatLng, b1: LatLng, b2: LatLng): boolean {
  const d1 = (b2.longitude - b1.longitude) * (a1.latitude - b1.latitude) +
             (b2.latitude - b1.latitude) * (b1.longitude - a1.longitude);
  const d2 = (b2.longitude - b1.longitude) * (a2.latitude - b1.latitude) +
             (b2.latitude - b1.latitude) * (b1.longitude - a2.longitude);
  const d3 = (a2.longitude - a1.longitude) * (b1.latitude - a1.latitude) +
             (a2.latitude - a1.latitude) * (a1.longitude - b1.longitude);
  const d4 = (a2.longitude - a1.longitude) * (b2.latitude - a1.latitude) +
             (a2.latitude - a1.latitude) * (a1.longitude - b2.longitude);

  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
      ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    return true;
  }

  // Collinear / endpoint touching
  if (d1 === 0 && onSegment(b1, b2, a1)) return true;
  if (d2 === 0 && onSegment(b1, b2, a2)) return true;
  if (d3 === 0 && onSegment(a1, a2, b1)) return true;
  if (d4 === 0 && onSegment(a1, a2, b2)) return true;

  return false;
}

function onSegment(a: LatLng, b: LatLng, c: LatLng): boolean {
  return (
    Math.min(a.longitude, b.longitude) <= c.longitude &&
    c.longitude <= Math.max(a.longitude, b.longitude) &&
    Math.min(a.latitude, b.latitude) <= c.latitude &&
    c.latitude <= Math.max(a.latitude, b.latitude)
  );
}

/**
 * Validate a polygon for self-intersections and minimum vertex count.
 */
export function validatePolygon(polygon: Polygon): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (polygon.length < 3) {
    errors.push('Polygon must have at least 3 vertices.');
    return { valid: false, errors };
  }

  // Check for duplicate consecutive points
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    if (a.latitude === b.latitude && a.longitude === b.longitude) {
      errors.push('Polygon contains duplicate consecutive vertices.');
      break;
    }
  }

  // Check for self-intersections (non-adjacent edges)
  const n = polygon.length;
  for (let i = 0; i < n; i++) {
    const a1 = polygon[i];
    const a2 = polygon[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (j === (i + n - 1) % n) continue; // skip adjacent
      const b1 = polygon[j];
      const b2 = polygon[(j + 1) % n];
      if (segmentsIntersect(a1, a2, b1, b2)) {
        errors.push('Polygon is self-intersecting.');
        return { valid: false, errors };
      }
    }
  }

  // Check WGS84 bounds
  for (const p of polygon) {
    if (p.latitude < -90 || p.latitude > 90) {
      errors.push('Latitude out of WGS84 range (-90 to 90).');
      return { valid: false, errors };
    }
    if (p.longitude < -180 || p.longitude > 180) {
      errors.push('Longitude out of WGS84 range (-180 to 180).');
      return { valid: false, errors };
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Convert polygon to GeoJSON for import/export.
 */
export function polygonToGeoJSON(polygon: Polygon): object {
  return {
    type: 'Feature',
    geometry: {
      type: 'Polygon',
      coordinates: [[...polygon.map((p) => [p.longitude, p.latitude]), [polygon[0].longitude, polygon[0].latitude]]],
    },
    properties: {},
  };
}

/**
 * Parse GeoJSON Polygon to LatLng array.
 */
export function geoJSONToPolygon(geojson: any): Polygon | null {
  try {
    const coords = geojson?.geometry?.coordinates?.[0] ?? geojson?.coordinates?.[0];
    if (!coords || coords.length < 3) return null;
    return coords.slice(0, -1).map((c: number[]) => ({
      latitude: c[1],
      longitude: c[0],
    }));
  } catch {
    return null;
  }
}
