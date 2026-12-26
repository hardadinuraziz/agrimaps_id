import { NextRequest, NextResponse } from 'next/server';
import { normalizeIndonesianAddressQueries } from '../../ui/geometry';

export type GeocodePlace = {
  id: string;
  title: string;
  subtitle: string;
  latitude: number;
  longitude: number;
  zoom: number;
  source: 'arcgis' | 'photon' | 'nominatim';
  bbox?: [number, number, number, number];
};

const REQUEST_HEADERS = {
  Accept: 'application/json',
  'Accept-Language': 'id,en;q=0.8',
  'User-Agent': 'AgriMap-AI-Geospatial/1.0 (local-dev)',
};

const STOP_TOKENS = new Set([
  'jl',
  'jln',
  'jalan',
  'gg',
  'gang',
  'no',
  'nomor',
  'rt',
  'rw',
  'ds',
  'desa',
  'kel',
  'kelurahan',
  'kec',
  'kecamatan',
  'kab',
  'kabupaten',
  'kota',
  'kp',
  'kampung',
  'ra',
  'kh',
  'dr',
  'ir',
  'h',
  'hj',
  'jend',
  'jenderal',
]);

function extractSignificantTokens(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !STOP_TOKENS.has(tok) && !/^\d+$/.test(tok));
}

function rankPlacesByQueryRelevance(
  places: GeocodePlace[],
  rawQuery: string,
  biasLat?: number,
  biasLng?: number,
): GeocodePlace[] {
  const tokens = extractSignificantTokens(rawQuery);
  const lastToken = tokens.length > 1 ? tokens[tokens.length - 1] : null;

  return [...places]
    .map((place, index) => {
      const haystack = `${place.title} ${place.subtitle}`.toLowerCase();
      let matchedCount = 0;
      for (const tok of tokens) {
        if (haystack.includes(tok)) {
          matchedCount += 1;
        }
      }
      let rankScore = matchedCount * 100 - index * 2;

      // Strong boost when the locality/city token at the end (e.g. "slawi") matches!
      if (lastToken && haystack.includes(lastToken)) {
        rankScore += 150;
      }

      // Bonus when all significant tokens match
      if (tokens.length > 0 && matchedCount === tokens.length) {
        rankScore += 200;
      }

      // Gentle proximity bonus to current map viewport (within ~150 km)
      if (typeof biasLat === 'number' && typeof biasLng === 'number') {
        const distDeg = Math.hypot(place.latitude - biasLat, place.longitude - biasLng);
        if (distDeg < 1.5) {
          rankScore += Math.round((1.5 - distDeg) * 35);
        }
      }

      return { place, rankScore };
    })
    .sort((a, b) => b.rankScore - a.rankScore)
    .map((entry) => entry.place);
}

async function searchArcGis(
  queries: string[],
  countryCode?: string,
  biasLat?: number,
  biasLng?: number,
): Promise<GeocodePlace[]> {
  const collected: GeocodePlace[] = [];

  for (const query of queries.slice(0, 2)) {
    const params = new URLSearchParams({
      SingleLine: query,
      f: 'json',
      outFields: 'Match_addr,LongLabel,ShortLabel,Addr_type,City,Subregion,Region,Country',
      maxLocations: '6',
    });
    if (countryCode) {
      params.set('countryCode', countryCode);
    }
    if (typeof biasLat === 'number' && typeof biasLng === 'number') {
      params.set('location', `${biasLng},${biasLat}`);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(
        `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?${params.toString()}`,
        { headers: REQUEST_HEADERS, signal: controller.signal, cache: 'no-store' },
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: Array<{
          address?: string;
          score?: number;
          location?: { x?: number; y?: number };
          extent?: { xmin?: number; ymin?: number; xmax?: number; ymax?: number };
          attributes?: {
            ShortLabel?: string;
            LongLabel?: string;
            Addr_type?: string;
            City?: string;
            Subregion?: string;
            Region?: string;
          };
        }>;
      };

      for (const [idx, c] of (data.candidates ?? []).entries()) {
        const lng = c.location?.x;
        const lat = c.location?.y;
        if (typeof lng !== 'number' || typeof lat !== 'number') continue;
        if ((c.score ?? 0) < 70) continue;

        const addrType = c.attributes?.Addr_type ?? '';
        const isStreetOrPoint =
          addrType === 'PointAddress' ||
          addrType === 'StreetAddress' ||
          addrType === 'StreetName' ||
          addrType === 'StreetInt' ||
          addrType === 'POI' ||
          addrType === 'Subaddress';

        const title =
          c.attributes?.ShortLabel || c.address?.split(',')[0]?.trim() || query;
        const subtitle =
          c.attributes?.LongLabel ||
          [c.attributes?.City, c.attributes?.Subregion, c.attributes?.Region]
            .filter(Boolean)
            .join(', ') ||
          c.address ||
          '';

        const bbox =
          c.extent &&
          typeof c.extent.xmin === 'number' &&
          typeof c.extent.ymin === 'number' &&
          typeof c.extent.xmax === 'number' &&
          typeof c.extent.ymax === 'number'
            ? ([c.extent.xmin, c.extent.ymin, c.extent.xmax, c.extent.ymax] as [
                number,
                number,
                number,
                number,
              ])
            : undefined;

        collected.push({
          id: `arcgis-${countryCode ?? 'world'}-${idx}-${lat.toFixed(5)}-${lng.toFixed(5)}`,
          title,
          subtitle,
          latitude: lat,
          longitude: lng,
          zoom: isStreetOrPoint ? 18 : 15.5,
          source: 'arcgis',
          bbox,
        });
      }
    } catch {
      // continue
    } finally {
      clearTimeout(timer);
    }
  }
  return collected;
}

async function searchPhoton(
  queries: string[],
  biasLat?: number,
  biasLng?: number,
): Promise<GeocodePlace[]> {
  const collected: GeocodePlace[] = [];
  for (const query of queries.slice(0, 2)) {
    const params = new URLSearchParams({
      q: query,
      limit: '6',
      lat: String(biasLat ?? -6.9),
      lon: String(biasLng ?? 108.5),
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
        headers: REQUEST_HEADERS,
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        features?: Array<{
          geometry?: { coordinates?: [number, number] };
          properties?: {
            name?: string;
            street?: string;
            housenumber?: string;
            district?: string;
            locality?: string;
            city?: string;
            county?: string;
            state?: string;
            country?: string;
            extent?: [number, number, number, number];
          };
        }>;
      };

      for (const [idx, f] of (data.features ?? []).entries()) {
        const coords = f.geometry?.coordinates;
        if (!coords || coords.length < 2) continue;
        const [lng, lat] = coords;
        const p = f.properties ?? {};
        const streetLine = [p.street, p.housenumber].filter(Boolean).join(' ');
        const title = p.name || streetLine || p.locality || p.city || query;
        const subtitleParts = [
          streetLine && streetLine !== title ? streetLine : null,
          p.locality,
          p.district,
          p.city,
          p.county,
          p.state,
          p.country,
        ].filter(Boolean);

        const isDetailed = Boolean(p.housenumber || p.street || p.name);
        collected.push({
          id: `photon-${idx}-${lat.toFixed(5)}-${lng.toFixed(5)}`,
          title,
          subtitle: subtitleParts.join(', '),
          latitude: lat,
          longitude: lng,
          zoom: isDetailed ? 17.5 : 15,
          source: 'photon',
          bbox: p.extent,
        });
      }
    } catch {
      // continue
    } finally {
      clearTimeout(timer);
    }
  }
  return collected;
}

async function searchNominatim(queries: string[]): Promise<GeocodePlace[]> {
  const collected: GeocodePlace[] = [];
  for (const q of queries.slice(0, 3)) {
    const params = new URLSearchParams({
      format: 'jsonv2',
      addressdetails: '1',
      limit: '5',
      countrycodes: 'id',
      q,
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        { headers: REQUEST_HEADERS, signal: controller.signal, cache: 'no-store' },
      );
      if (!res.ok) continue;
      const items = (await res.json()) as Array<{
        place_id: number;
        lat: string;
        lon: string;
        name?: string;
        display_name: string;
        category?: string;
        boundingbox?: [string, string, string, string];
      }>;
      if (!items.length) continue;

      for (const item of items) {
        const lat = Number(item.lat);
        const lng = Number(item.lon);
        const parts = item.display_name.split(',').map((s) => s.trim());
        const title = item.name || parts[0] || q;
        const subtitle = parts.slice(1, 5).join(', ');
        const isStreet =
          item.category === 'highway' ||
          item.category === 'building' ||
          item.category === 'amenity' ||
          item.category === 'office' ||
          item.category === 'shop';
        const bb = item.boundingbox
          ? ([
              Number(item.boundingbox[2]),
              Number(item.boundingbox[0]),
              Number(item.boundingbox[3]),
              Number(item.boundingbox[1]),
            ] as [number, number, number, number])
          : undefined;
        collected.push({
          id: `nominatim-${item.place_id}`,
          title,
          subtitle,
          latitude: lat,
          longitude: lng,
          zoom: isStreet ? 18 : 15.5,
          source: 'nominatim' as const,
          bbox: bb,
        });
      }
      if (collected.length >= 3) break;
    } catch {
      // try next normalized variant
    } finally {
      clearTimeout(timer);
    }
  }
  return collected;
}

function deduplicatePlaces(places: GeocodePlace[]): GeocodePlace[] {
  const unique: GeocodePlace[] = [];
  for (const candidate of places) {
    const isDup = unique.some(
      (existing) =>
        Math.abs(existing.latitude - candidate.latitude) < 0.0008 &&
        Math.abs(existing.longitude - candidate.longitude) < 0.0008,
    );
    if (!isDup) {
      unique.push(candidate);
    }
  }
  return unique.slice(0, 7);
}

export async function GET(request: NextRequest) {
  const rawQuery = request.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (rawQuery.length < 2) {
    return NextResponse.json({ items: [] });
  }

  const latParam = request.nextUrl.searchParams.get('lat');
  const lngParam = request.nextUrl.searchParams.get('lng');
  const biasLat = latParam && Number.isFinite(Number(latParam)) ? Number(latParam) : undefined;
  const biasLng = lngParam && Number.isFinite(Number(lngParam)) ? Number(lngParam) : undefined;

  const variants = normalizeIndonesianAddressQueries(rawQuery);

  const [nominatimResults, arcgisIdResults, photonResults] = await Promise.all([
    searchNominatim(variants),
    searchArcGis(variants, 'IDN', biasLat, biasLng),
    searchPhoton(variants, biasLat, biasLng),
  ]);

  const ranked = rankPlacesByQueryRelevance(
    [...nominatimResults, ...arcgisIdResults, ...photonResults],
    rawQuery,
    biasLat,
    biasLng,
  );
  let combined = deduplicatePlaces(ranked);

  if (combined.length === 0) {
    const globalArcGis = await searchArcGis(variants, undefined, biasLat, biasLng);
    combined = deduplicatePlaces(
      rankPlacesByQueryRelevance(globalArcGis, rawQuery, biasLat, biasLng),
    );
  }

  return NextResponse.json({ items: combined });
}
