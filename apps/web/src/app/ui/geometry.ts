export type Position = [longitude: number, latitude: number];
export type PolygonCoordinates = Position[][];
export type Measurement = {
  areaSqMeters: number;
  perimeterMeters: number;
  centroid: { longitude: number; latitude: number };
  valid: boolean;
};

const EARTH_RADIUS_METERS = 6_371_008.8;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineDistanceMeters(a: Position, b: Position): number {
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function computeGeodesicMeasurement(coordinates: PolygonCoordinates): Measurement {
  const ring = coordinates[0];
  if (!ring || ring.length < 4) {
    throw new Error('A closed polygon ring needs at least four positions.');
  }

  let areaAccumulator = 0;
  let perimeterMeters = 0;
  let sumLon = 0;
  let sumLat = 0;
  const openCount = ring.length - 1;

  for (let i = 0; i < openCount; i += 1) {
    const p1 = ring[i];
    const p2 = ring[i + 1];
    perimeterMeters += haversineDistanceMeters(p1, p2);
    areaAccumulator += toRad(p2[0] - p1[0]) * (2 + Math.sin(toRad(p1[1])) + Math.sin(toRad(p2[1])));
    sumLon += p1[0];
    sumLat += p1[1];
  }

  const areaSqMeters = Math.abs((areaAccumulator * EARTH_RADIUS_METERS * EARTH_RADIUS_METERS) / 2);
  return {
    valid: true,
    areaSqMeters,
    perimeterMeters,
    centroid: {
      longitude: sumLon / openCount,
      latitude: sumLat / openCount,
    },
  };
}

/**
 * Parses decimal coordinates ("-6.9823, 109.1354"), Google Maps URLs
 * (".../@-6.9823,109.1354,17z" or "...!3d-6.9823!4d109.1354"), or DMS strings.
 */
export function parseCoordinateInput(raw: string): Position | null {
  const text = raw.trim();
  if (!text) return null;

  // 1. Google Maps !3d<lat>!4d<lng> pin coordinates (most accurate pin in GMaps URLs)
  const gmapsPinMatch = text.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (gmapsPinMatch) {
    const lat = Number(gmapsPinMatch[1]);
    const lng = Number(gmapsPinMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return [lng, lat];
    }
  }

  // 2. Google Maps /@<lat>,<lng> or ?q=<lat>,<lng> or ll=<lat>,<lng>
  const gmapsUrlMatch = text.match(/(?:@|[?&](?:q|ll|query)=)(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  if (gmapsUrlMatch) {
    const lat = Number(gmapsUrlMatch[1]);
    const lng = Number(gmapsUrlMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return [lng, lat];
    }
  }

  // 3. DMS format e.g. 6°58'56.3"S 109°08'07.4"E
  const dmsRegex =
    /(\d{1,3})[°\s]+(\d{1,2})['′\s]+(\d{1,2}(?:\.\d+)?)["″]?\s*([NSns])[\s,;]+(\d{1,3})[°\s]+(\d{1,2})['′\s]+(\d{1,2}(?:\.\d+)?)["″]?\s*([EWew])/;
  const dmsMatch = text.match(dmsRegex);
  if (dmsMatch) {
    let lat = Number(dmsMatch[1]) + Number(dmsMatch[2]) / 60 + Number(dmsMatch[3]) / 3600;
    if (dmsMatch[4].toUpperCase() === 'S') lat = -lat;
    let lng = Number(dmsMatch[5]) + Number(dmsMatch[6]) / 60 + Number(dmsMatch[7]) / 3600;
    if (dmsMatch[8].toUpperCase() === 'W') lng = -lng;
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return [lng, lat];
    }
  }

  // 4. Plain "lat, lng" or "lng, lat"
  const match = text.match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const first = Number(match[1]);
  const second = Number(match[2]);
  if (!Number.isFinite(first) || !Number.isFinite(second)) return null;

  if (first >= -90 && first <= 90 && second >= -180 && second <= 180) {
    return [second, first];
  }
  if (second >= -90 && second <= 90 && first >= -180 && first <= 180) {
    return [first, second];
  }
  return null;
}

/**
 * Expands common Indonesian address abbreviations ("jl ra kartini no 5 slawi"
 * -> "Jalan R.A. Kartini Slawi") so OSM/Nominatim/Photon/ArcGIS match reliably.
 */
export function normalizeIndonesianAddressQueries(raw: string): string[] {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return [];

  const expanded = cleaned
    .replace(/\b(?:jln|jl)\.?\s+/gi, 'Jalan ')
    .replace(/\bgg\.?\s+/gi, 'Gang ')
    .replace(/\bds\.?\s+/gi, 'Desa ')
    .replace(/\bkel\.?\s+/gi, 'Kelurahan ')
    .replace(/\bkec\.?\s+/gi, 'Kecamatan ')
    .replace(/\bkab\.?\s+/gi, 'Kabupaten ')
    .replace(/\bkp\.?\s+/gi, 'Kampung ')
    .replace(/\bra\.?\s+/gi, 'R.A. ')
    .replace(/\bkh\.?\s+/gi, 'K.H. ')
    .replace(/\bjend\.?\s+/gi, 'Jenderal ')
    .replace(/\bletjend\.?\s+/gi, 'Letjen ')
    .replace(/\bmayjend\.?\s+/gi, 'Mayjen ')
    .replace(/\bdr\.?\s+/gi, 'Dr. ')
    .replace(/\bir\.?\s+/gi, 'Ir. ')
    .replace(/\bh\.?\s+/gi, 'H. ')
    .replace(/\s+/g, ' ')
    .trim();

  // Variant without RT/RW/Kodepos/No. noise for street-level fallback when exact house number isn't indexed
  const withoutHouseNoise = expanded
    .replace(/\b(?:rt|rw)\.?\s*\d+(?:\s*\/\s*(?:rt|rw)?\.?\s*\d+)?/gi, ' ')
    .replace(/\b(?:no|nomor)\.?\s*\d+[a-zA-Z]?\b/gi, ' ')
    .replace(/\b\d{5}\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Variant without dots in initials (e.g. "Jalan RA Kartini Slawi")
  const withoutInitialsDots = withoutHouseNoise.replace(/\b([A-Z])\.([A-Z])\.\s*/gi, '$1$2 ');

  // Variant without Indonesian honorific prefixes after "Jalan" (OSM often stores "Jalan Kartini", "Jalan Sudirman", "Jalan Ahmad Dahlan")
  const withoutHonorifics = withoutHouseNoise
    .replace(
      /\b(Jalan|Gang)\s+(?:R\.?A\.?|K\.?H\.?|Jenderal|Letjen|Mayjen|Kolonel|Kapten|Prof\.?|Dr\.?|Ir\.?|H\.?|Hj\.?)\s+/gi,
      '$1 ',
    )
    .replace(/\s+/g, ' ')
    .trim();

  const candidates = [
    expanded,
    withoutHonorifics,
    withoutHouseNoise,
    withoutInitialsDots,
    cleaned,
  ];
  return Array.from(new Set(candidates.filter((q) => q.length >= 2)));
}

export function parsePolygonGeoJson(input: unknown): PolygonCoordinates {
  let geometry: unknown = input;

  if (typeof input === 'string') {
    try {
      geometry = JSON.parse(input) as unknown;
    } catch {
      throw new Error('The selected file is not valid JSON.');
    }
  }

  if (
    geometry !== null &&
    typeof geometry === 'object' &&
    'type' in geometry &&
    geometry.type === 'Feature'
  ) {
    geometry = 'geometry' in geometry ? geometry.geometry : undefined;
  }

  if (
    geometry !== null &&
    typeof geometry === 'object' &&
    'type' in geometry &&
    geometry.type === 'FeatureCollection' &&
    'features' in geometry &&
    Array.isArray(geometry.features) &&
    geometry.features.length > 0
  ) {
    const firstFeature = geometry.features[0];
    if (firstFeature && typeof firstFeature === 'object' && 'geometry' in firstFeature) {
      geometry = firstFeature.geometry;
    }
  }

  if (
    geometry === null ||
    typeof geometry !== 'object' &&
    true
  ) {
    // fallthrough handled below
  }

  if (
    geometry === null ||
    typeof geometry !== 'object' ||
    !('type' in geometry) ||
    geometry.type !== 'Polygon' ||
    !('coordinates' in geometry) ||
    !Array.isArray(geometry.coordinates)
  ) {
    throw new Error('Import a GeoJSON Polygon or Polygon Feature.');
  }

  const coordinates = geometry.coordinates as unknown;
  if (
    !Array.isArray(coordinates) ||
    coordinates.length < 1 ||
    !Array.isArray(coordinates[0])
  ) {
    throw new Error('Only Polygon boundaries with an exterior ring are supported.');
  }

  const ring = coordinates[0] as unknown[];
  if (ring.length < 4) {
    throw new Error('A polygon boundary needs at least three vertices.');
  }

  const positions = ring.map((point): Position => {
    if (
      !Array.isArray(point) ||
      point.length < 2 ||
      typeof point[0] !== 'number' ||
      typeof point[1] !== 'number' ||
      !Number.isFinite(point[0]) ||
      !Number.isFinite(point[1]) ||
      point[0] < -180 ||
      point[0] > 180 ||
      point[1] < -90 ||
      point[1] > 90
    ) {
      throw new Error('Every vertex must contain a valid longitude and latitude.');
    }
    return [point[0], point[1]];
  });

  const first = positions[0];
  const last = positions[positions.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    throw new Error('The polygon ring must be closed (first and last vertices must match).');
  }
  return [positions];
}

export function formatArea(areaSqMeters: number): string {
  if (!Number.isFinite(areaSqMeters) || areaSqMeters < 0) {
    throw new Error('Area must be a non-negative finite number.');
  }
  return areaSqMeters >= 10_000
    ? `${(areaSqMeters / 10_000).toLocaleString(undefined, { maximumFractionDigits: 2 })} ha`
    : `${areaSqMeters.toLocaleString(undefined, { maximumFractionDigits: 1 })} m²`;
}
