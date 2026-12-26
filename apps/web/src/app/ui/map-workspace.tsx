'use client';

import {
  ChangeEvent,
  FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ArrowDownToLine,
  Check,
  CircleHelp,
  CloudUpload,
  Crosshair,
  Eraser,
  Globe,
  Layers,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Mountain,
  MousePointer2,
  Pencil,
  Plus,
  Ruler,
  Search,
  Sprout,
  Undo2,
  X,
} from 'lucide-react';
import {
  AttributionControl,
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  Popup,
  ScaleControl,
  setWorkerUrl,
  type GeoJSONSource,
} from 'maplibre-gl';
import type { Feature, FeatureCollection, Geometry, Polygon } from 'geojson';
import {
  computeGeodesicMeasurement,
  formatArea,
  parseCoordinateInput,
  parsePolygonGeoJson,
  type Measurement,
  type PolygonCoordinates,
  type Position,
} from './geometry';

setWorkerUrl(
  new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString(),
);

type MapFeature = Feature<Geometry, { index?: number }>;
type BasemapMode = 'hybrid' | 'satellite' | 'terrain' | 'street';

type GeocodeSuggestion = {
  id: string;
  title: string;
  subtitle: string;
  latitude: number;
  longitude: number;
  zoom: number;
  source: string;
  bbox?: [number, number, number, number];
};

const DEFAULT_CENTER: Position = [107.8195, -6.284];
const SAMPLE_KEBUN_VERTICES: Position[] = [
  [107.818, -6.285],
  [107.821, -6.285],
  [107.821, -6.283],
  [107.818, -6.283],
];

const AI_API_BASE =
  process.env.NEXT_PUBLIC_AI_API_BASE_URL ?? 'http://127.0.0.1:8000';

const BASEMAP_OPTIONS: Array<{
  id: BasemapMode;
  label: string;
  shortLabel: string;
  sourceLabel: string;
  disclaimer: string;
}> = [
  {
    id: 'hybrid',
    label: 'Hybrid (Satelit + Jalan)',
    shortLabel: 'Hybrid',
    sourceLabel: 'Esri World Imagery + Labels',
    disclaimer:
      'Citra satelit Esri World Imagery dengan label jalan & batas wilayah. Luas & keliling dihitung dengan geodetik WGS84 (bukan ukur kadaster BPN).',
  },
  {
    id: 'satellite',
    label: 'Satellite (Earth)',
    shortLabel: 'Satelit',
    sourceLabel: 'Esri World Imagery',
    disclaimer:
      'Citra satelit Esri World Imagery resolusi tinggi untuk pemetaan tajuk kebun & petak lahan. Luas & keliling menggunakan geodetik WGS84.',
  },
  {
    id: 'terrain',
    label: 'Topografi (Kontur)',
    shortLabel: 'Kontur',
    sourceLabel: 'OpenTopoMap',
    disclaimer:
      'Peta kontur topografi OpenTopoMap untuk kemiringan & elevasi kebun. Luas & keliling menggunakan geodetik WGS84.',
  },
  {
    id: 'street',
    label: 'Street Map',
    shortLabel: 'Jalan',
    sourceLabel: 'OpenStreetMap',
    disclaimer:
      'Peta jalan OpenStreetMap contributors. Luas & keliling menggunakan geodetik WGS84.',
  },
];

function collection(vertices: Position[], completed: boolean): FeatureCollection {
  const features: MapFeature[] = [];
  if (vertices.length >= 2) {
    if (completed && vertices.length >= 3) {
      const ring = [...vertices, vertices[0]];
      features.push({
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: [ring] },
      });
    } else {
      features.push({
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: vertices },
      });
    }
  }
  vertices.forEach((position, index) => {
    features.push({
      type: 'Feature',
      properties: { index },
      geometry: { type: 'Point', coordinates: position },
    });
  });
  return { type: 'FeatureCollection', features };
}

function applyBasemapLayers(instance: MapLibreMap, basemap: BasemapMode) {
  const visibility: Record<string, 'visible' | 'none'> = {
    'layer-osm': basemap === 'street' ? 'visible' : 'none',
    'layer-opentopo': basemap === 'terrain' ? 'visible' : 'none',
    'layer-satellite': basemap === 'satellite' || basemap === 'hybrid' ? 'visible' : 'none',
    'layer-hybrid-roads': basemap === 'hybrid' ? 'visible' : 'none',
    'layer-hybrid-labels': basemap === 'hybrid' ? 'visible' : 'none',
  };

  for (const [layerId, vis] of Object.entries(visibility)) {
    if (instance.getLayer(layerId)) {
      instance.setLayoutProperty(layerId, 'visibility', vis);
    }
  }

  const isSatellite = basemap === 'satellite' || basemap === 'hybrid';
  if (instance.getLayer('field-fill')) {
    instance.setPaintProperty('field-fill', 'fill-color', isSatellite ? '#4ade80' : '#438c62');
    instance.setPaintProperty('field-fill', 'fill-opacity', isSatellite ? 0.28 : 0.2);
  }
  if (instance.getLayer('field-line')) {
    instance.setPaintProperty('field-line', 'line-color', isSatellite ? '#facc15' : '#24774e');
  }
  if (instance.getLayer('field-vertices')) {
    instance.setPaintProperty(
      'field-vertices',
      'circle-stroke-color',
      isSatellite ? '#ca8a04' : '#24774e',
    );
  }
}

export default function MapWorkspace() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const searchMarkerRef = useRef<Marker | null>(null);
  const verticesRef = useRef<Position[]>([]);
  const completedRef = useRef(false);
  const modeRef = useRef<'draw' | 'edit'>('draw');
  const draggingRef = useRef<number | null>(null);

  const [basemap, setBasemap] = useState<BasemapMode>('hybrid');
  const [vertices, setVertices] = useState<Position[]>([]);
  const [completed, setCompleted] = useState(false);
  const [mode, setMode] = useState<'draw' | 'edit'>('draw');
  const [measurement, setMeasurement] = useState<Measurement | null>(null);
  const [measurementMethod, setMeasurementMethod] = useState<string>('WGS84 geodesic calculation');
  const [apiError, setApiError] = useState('');
  const [importError, setImportError] = useState('');
  const [busy, setBusy] = useState(false);
  const [locationLabel, setLocationLabel] = useState('Subang, Jawa Barat (-6.2840, 107.8195)');
  const [placeQuery, setPlaceQuery] = useState('');
  const [searchingPlace, setSearchingPlace] = useState(false);
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);

  const activeBasemapMeta =
    BASEMAP_OPTIONS.find((item) => item.id === basemap) ?? BASEMAP_OPTIONS[0];

  const placeSearchPin = useCallback((coords: Position, title: string, subtitle?: string) => {
    if (!map.current) return;
    if (searchMarkerRef.current) {
      searchMarkerRef.current.remove();
      searchMarkerRef.current = null;
    }
    const popup = new Popup({ offset: 25, closeButton: false }).setHTML(
      `<div style="font-size:11px;line-height:1.4;color:#1d3127"><strong>${title}</strong>${
        subtitle ? `<div style="color:#66756b;font-size:10px">${subtitle}</div>` : ''
      }</div>`,
    );
    const marker = new Marker({ color: '#ef4444' })
      .setLngLat(coords)
      .setPopup(popup)
      .addTo(map.current);
    marker.togglePopup();
    searchMarkerRef.current = marker;
  }, []);

  const selectSuggestion = useCallback(
    (item: GeocodeSuggestion) => {
      if (!map.current) return;
      const coords: Position = [item.longitude, item.latitude];
      map.current.flyTo({ center: coords, zoom: item.zoom ?? 17.5, essential: true });
      placeSearchPin(coords, item.title, item.subtitle);
      setPlaceQuery(item.subtitle ? `${item.title}, ${item.subtitle}` : item.title);
      setLocationLabel(
        `${item.title}${item.subtitle ? ` — ${item.subtitle}` : ''} (${item.latitude.toFixed(5)}, ${item.longitude.toFixed(5)})`,
      );
      setSuggestionsOpen(false);
      setApiError('');
    },
    [placeSearchPin],
  );

  // Debounced address autocomplete as user types
  useEffect(() => {
    const q = placeQuery.trim();
    if (q.length < 3 || parseCoordinateInput(q)) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const c = map.current?.getCenter();
        const bias = c ? `&lat=${c.lat.toFixed(4)}&lng=${c.lng.toFixed(4)}` : '';
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}${bias}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { items?: GeocodeSuggestion[] };
        setSuggestions(data.items ?? []);
      } catch {
        // Ignore aborted autocomplete requests
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [placeQuery]);

  const updateVertices = useCallback((next: Position[], isCompleted = completedRef.current) => {
    verticesRef.current = next;
    completedRef.current = isCompleted;
    setVertices(next);
    setCompleted(isCompleted);
    const source = map.current?.getSource('field-geometry') as GeoJSONSource | undefined;
    source?.setData(collection(next, isCompleted));
    if (!isCompleted) {
      setMeasurement(null);
    }
    setApiError('');
  }, []);

  const requestMeasurement = useCallback(async (coordinates: PolygonCoordinates) => {
    setBusy(true);
    setApiError('');
    try {
      const response = await fetch(`${AI_API_BASE}/v1/geometry/measure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          geometry: { type: 'Polygon', coordinates },
        }),
      });
      if (!response.ok) {
        throw new Error(`Geospatial API ${response.status}`);
      }
      const result = (await response.json()) as Measurement;
      if (
        !result.valid ||
        !Number.isFinite(result.areaSqMeters) ||
        !Number.isFinite(result.perimeterMeters) ||
        !Number.isFinite(result.centroid?.longitude) ||
        !Number.isFinite(result.centroid?.latitude)
      ) {
        throw new Error('Invalid measurement payload');
      }
      setMeasurement(result);
      setMeasurementMethod('WGS84 ellipsoidal geodesic (API)');
    } catch {
      try {
        const localResult = computeGeodesicMeasurement(coordinates);
        setMeasurement(localResult);
        setMeasurementMethod('WGS84 geodesic calculation (lokal)');
      } catch (fallbackErr) {
        setApiError(
          fallbackErr instanceof Error ? fallbackErr.message : 'Gagal menghitung luas poligon.',
        );
      }
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    const instance = new MapLibreMap({
      container: mapContainer.current,
      center: DEFAULT_CENTER,
      zoom: 15,
      maxZoom: 19,
      style: {
        version: 8,
        sources: {
          'osm-tiles': {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            maxzoom: 19,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          },
          'opentopo-tiles': {
            type: 'raster',
            tiles: ['https://tile.opentopomap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            maxzoom: 17,
            attribution: '&copy; OpenTopoMap (CC-BY-SA)',
          },
          'esri-satellite': {
            type: 'raster',
            tiles: [
              'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            ],
            tileSize: 256,
            maxzoom: 19,
            attribution: 'Tiles &copy; Esri, Maxar, Earthstar Geographics',
          },
          'esri-roads': {
            type: 'raster',
            tiles: [
              'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
            ],
            tileSize: 256,
            maxzoom: 19,
          },
          'esri-labels': {
            type: 'raster',
            tiles: [
              'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
            ],
            tileSize: 256,
            maxzoom: 19,
          },
        },
        layers: [
          {
            id: 'layer-osm',
            type: 'raster',
            source: 'osm-tiles',
            layout: { visibility: 'none' },
          },
          {
            id: 'layer-opentopo',
            type: 'raster',
            source: 'opentopo-tiles',
            layout: { visibility: 'none' },
          },
          {
            id: 'layer-satellite',
            type: 'raster',
            source: 'esri-satellite',
            layout: { visibility: 'visible' },
          },
          {
            id: 'layer-hybrid-roads',
            type: 'raster',
            source: 'esri-roads',
            layout: { visibility: 'visible' },
          },
          {
            id: 'layer-hybrid-labels',
            type: 'raster',
            source: 'esri-labels',
            layout: { visibility: 'visible' },
          },
        ],
      },
      attributionControl: false,
    });

    map.current = instance;
    instance.addControl(new NavigationControl({ showCompass: true }), 'top-right');
    instance.addControl(new ScaleControl({ maxWidth: 110, unit: 'metric' }), 'bottom-left');
    instance.addControl(new AttributionControl({ compact: true }), 'bottom-right');

    instance.on('moveend', () => {
      const c = instance.getCenter();
      setLocationLabel(
        `Koordinat tengah: ${c.lat.toFixed(5)}, ${c.lng.toFixed(5)} · Zoom ${instance.getZoom().toFixed(1)}`,
      );
    });

    instance.on('load', () => {
      instance.addSource('field-geometry', {
        type: 'geojson',
        data: collection(verticesRef.current, completedRef.current),
      });
      instance.addLayer({
        id: 'field-fill',
        type: 'fill',
        source: 'field-geometry',
        filter: ['==', '$type', 'Polygon'],
        paint: { 'fill-color': '#4ade80', 'fill-opacity': 0.28 },
      });
      instance.addLayer({
        id: 'field-line',
        type: 'line',
        source: 'field-geometry',
        filter: ['in', '$type', 'LineString', 'Polygon'],
        paint: { 'line-color': '#facc15', 'line-width': 3, 'line-dasharray': [2, 1] },
      });
      instance.addLayer({
        id: 'field-vertices',
        type: 'circle',
        source: 'field-geometry',
        filter: ['==', '$type', 'Point'],
        paint: {
          'circle-radius': 6,
          'circle-color': '#ffffff',
          'circle-stroke-color': '#ca8a04',
          'circle-stroke-width': 2.5,
        },
      });

      instance.on('mousedown', 'field-vertices', (event) => {
        if (modeRef.current !== 'edit' || !event.features?.length) return;
        const index = event.features[0].properties?.index;
        if (typeof index !== 'number') return;
        draggingRef.current = index;
        instance.getCanvas().style.cursor = 'grabbing';
        event.preventDefault();
      });
      instance.on('mousemove', (event) => {
        const index = draggingRef.current;
        if (index === null) return;
        const next = [...verticesRef.current];
        next[index] = [event.lngLat.lng, event.lngLat.lat];
        updateVertices(next);
      });
      instance.on('mouseup', () => {
        const wasDragging = draggingRef.current !== null;
        draggingRef.current = null;
        instance.getCanvas().style.cursor = '';
        if (wasDragging && completedRef.current) {
          void requestMeasurement([closedRing(verticesRef.current)]);
        }
      });
      instance.on('mouseenter', 'field-vertices', () => {
        instance.getCanvas().style.cursor = modeRef.current === 'edit' ? 'grab' : 'crosshair';
      });
      instance.on('mouseleave', 'field-vertices', () => {
        if (draggingRef.current === null) instance.getCanvas().style.cursor = '';
      });
    });

    instance.on('click', (event) => {
      if (modeRef.current !== 'draw' || completedRef.current) return;
      updateVertices([...verticesRef.current, [event.lngLat.lng, event.lngLat.lat]]);
    });

    return () => {
      searchMarkerRef.current?.remove();
      searchMarkerRef.current = null;
      instance.remove();
      map.current = null;
    };
  }, [requestMeasurement, updateVertices]);

  useEffect(() => {
    if (map.current) {
      applyBasemapLayers(map.current, basemap);
    }
  }, [basemap]);

  useEffect(() => {
    modeRef.current = mode;
    if (map.current) {
      map.current.getCanvas().style.cursor = mode === 'draw' ? 'crosshair' : '';
    }
  }, [mode]);

  function closedRing(points: Position[]): Position[] {
    return [...points, points[0]];
  }

  function finishDrawing() {
    if (vertices.length < 3) {
      setApiError('Tambahkan minimal 3 titik sudut sebelum menutup poligon lahan.');
      return;
    }
    updateVertices(vertices, true);
    setMode('edit');
    void requestMeasurement([closedRing(vertices)]);
  }

  function undoVertex() {
    if (vertices.length === 0) return;
    updateVertices(vertices.slice(0, -1), false);
    setMode('draw');
  }

  function clearBoundary() {
    updateVertices([], false);
    setMeasurement(null);
    setMode('draw');
    setImportError('');
    setApiError('');
    if (searchMarkerRef.current) {
      searchMarkerRef.current.remove();
      searchMarkerRef.current = null;
    }
  }

  function loadSamplePlantation() {
    updateVertices(SAMPLE_KEBUN_VERTICES, true);
    setMode('edit');
    void requestMeasurement([closedRing(SAMPLE_KEBUN_VERTICES)]);
    const bounds = SAMPLE_KEBUN_VERTICES.reduce(
      (current, position) => current.extend(position),
      new LngLatBounds(SAMPLE_KEBUN_VERTICES[0], SAMPLE_KEBUN_VERTICES[0]),
    );
    map.current?.fitBounds(bounds, { padding: 80, maxZoom: 17 });
  }

  async function handleLocationSearch(event: FormEvent) {
    event.preventDefault();
    const q = placeQuery.trim();
    if (!q || !map.current) return;

    setApiError('');
    const parsedCoords = parseCoordinateInput(q);
    if (parsedCoords) {
      map.current.flyTo({ center: parsedCoords, zoom: 18, essential: true });
      placeSearchPin(
        parsedCoords,
        'Titik Koordinat',
        `${parsedCoords[1].toFixed(6)}, ${parsedCoords[0].toFixed(6)}`,
      );
      setLocationLabel(
        `Koordinat: ${parsedCoords[1].toFixed(5)}, ${parsedCoords[0].toFixed(5)}`,
      );
      setSuggestionsOpen(false);
      return;
    }

    setSearchingPlace(true);
    try {
      const c = map.current?.getCenter();
      const bias = c ? `&lat=${c.lat.toFixed(4)}&lng=${c.lng.toFixed(4)}` : '';
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}${bias}`);
      if (!res.ok) {
        throw new Error('Pencarian lokasi gagal.');
      }
      const data = (await res.json()) as { items?: GeocodeSuggestion[] };
      const items = data.items ?? [];
      if (!items.length) {
        setApiError(
          `Alamat "${q}" belum ditemukan. Anda juga bisa menempelkan link Google Maps atau koordinat "lat, lng".`,
        );
        return;
      }
      setSuggestions(items);
      selectSuggestion(items[0]);
      if (items.length > 1) {
        setSuggestionsOpen(true);
      }
    } catch {
      setApiError('Gagal menghubungi layanan pencarian alamat. Coba masukkan koordinat "lat, lng".');
    } finally {
      setSearchingPlace(false);
    }
  }

  async function importGeoJson(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const coordinates = parsePolygonGeoJson(await file.text());
      const next = coordinates[0].slice(0, -1);
      updateVertices(next, true);
      setMode('edit');
      setImportError('');
      void requestMeasurement(coordinates);
      const bounds = next.reduce(
        (current, position) => current.extend(position),
        new LngLatBounds(next[0], next[0]),
      );
      map.current?.fitBounds(bounds, { padding: 80, maxZoom: 17 });
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Could not import this file.');
    }
  }

  function exportGeoJson() {
    if (!completed || vertices.length < 3) return;
    const feature: Feature<Polygon> = {
      type: 'Feature',
      properties: {
        source: 'AgriMap AI',
        basemap,
        areaSqMeters: measurement?.areaSqMeters ?? null,
        areaHectares: measurement ? Number((measurement.areaSqMeters / 10_000).toFixed(4)) : null,
        perimeterMeters: measurement?.perimeterMeters ?? null,
      },
      geometry: { type: 'Polygon', coordinates: [closedRing(vertices)] },
    };
    const blob = new Blob([JSON.stringify(feature, null, 2)], {
      type: 'application/geo+json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'agrimap-field-boundary.geojson';
    link.click();
    URL.revokeObjectURL(url);
  }

  function locateUserOrDefault() {
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: Position = [pos.coords.longitude, pos.coords.latitude];
          map.current?.flyTo({ center: coords, zoom: 17.5, essential: true });
          placeSearchPin(
            coords,
            'Lokasi GPS Anda',
            `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`,
          );
          setLocationLabel(
            `Lokasi GPS Anda (${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)})`,
          );
        },
        () => {
          map.current?.flyTo({ center: DEFAULT_CENTER, zoom: 15, essential: true });
          setLocationLabel('Kebun Percontohan Subang (-6.2840, 107.8195)');
        },
        { enableHighAccuracy: true, timeout: 6000 },
      );
      return;
    }
    map.current?.flyTo({ center: DEFAULT_CENTER, zoom: 15, essential: true });
  }

  return (
    <section id="field-workspace" className="map-card" aria-label="Field mapping workspace">
      <div className="map-toolbar">
        <div className="map-title-group">
          <span className="map-title-icon">
            <MapIcon size={17} />
          </span>
          <div>
            <strong>Pemetaan Lahan &amp; Kebun</strong>
            <small>Gambar batas poligon di atas citra satelit Earth atau impor GeoJSON</small>
          </div>
          <span className="map-count">{completed ? '1 petak terukur' : `${vertices.length} titik`}</span>
        </div>

        <div className="map-search-wrapper">
          <form className="map-search-form" onSubmit={handleLocationSearch}>
            <Search size={13} />
            <input
              type="text"
              value={placeQuery}
              onFocus={() => {
                if (suggestions.length > 0) setSuggestionsOpen(true);
              }}
              onBlur={() => setTimeout(() => setSuggestionsOpen(false), 200)}
              onChange={(e) => {
                setPlaceQuery(e.target.value);
                setSuggestionsOpen(true);
              }}
              placeholder="Ketik alamat jalan/desa, link GMaps, atau -6.98, 109.13"
              aria-label="Cari alamat spesifik, desa, link Google Maps, atau koordinat"
            />
            {placeQuery ? (
              <button
                type="button"
                className="map-search-clear"
                aria-label="Hapus pencarian"
                onClick={() => {
                  setPlaceQuery('');
                  setSuggestions([]);
                  setSuggestionsOpen(false);
                }}
              >
                <X size={12} />
              </button>
            ) : null}
            <button type="submit" className="map-search-submit" disabled={searchingPlace || !placeQuery.trim()}>
              {searchingPlace ? '…' : 'Cari'}
            </button>
          </form>

          {suggestionsOpen && suggestions.length > 0 ? (
            <div className="map-suggestions-dropdown" role="listbox" aria-label="Saran alamat">
              {suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="map-suggestion-item"
                  onMouseDown={() => selectSuggestion(item)}
                >
                  <MapPin size={14} className="map-suggestion-icon" />
                  <div className="map-suggestion-text">
                    <strong>{item.title}</strong>
                    {item.subtitle ? <small>{item.subtitle}</small> : null}
                  </div>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="map-actions">
          <button
            type="button"
            className="button button-small button-outline"
            onClick={loadSamplePlantation}
            title="Muat contoh poligon petak sawah Subang"
          >
            <Sprout size={14} /> Contoh Kebun
          </button>
          <label className="button button-small button-outline import-button">
            <CloudUpload size={15} /> Import GeoJSON
            <input
              type="file"
              accept=".json,.geojson,application/geo+json,application/json"
              onChange={importGeoJson}
            />
          </label>
          <button
            type="button"
            className="button button-small button-outline"
            disabled={!completed}
            onClick={exportGeoJson}
          >
            <ArrowDownToLine size={15} /> Export
          </button>
          <button type="button" className="button button-small button-outline" onClick={clearBoundary}>
            <Eraser size={15} /> Clear
          </button>
        </div>
      </div>

      <div className="map-viewport">
        <div
          ref={mapContainer}
          className="map-canvas"
          aria-label="Interactive satellite and street map canvas. Click to draw a polygon."
        />
        <div className="map-overlay map-overlay-top">
          <div className="basemap-switcher" role="tablist" aria-label="Pilih jenis peta dasar">
            {BASEMAP_OPTIONS.map((opt) => {
              const IconComp =
                opt.id === 'satellite'
                  ? Globe
                  : opt.id === 'hybrid'
                    ? Layers
                    : opt.id === 'terrain'
                      ? Mountain
                      : MapIcon;
              const isSelected = basemap === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`basemap-btn${isSelected ? ' selected' : ''}`}
                  onClick={() => setBasemap(opt.id)}
                  title={opt.label}
                >
                  <IconComp size={13} />
                  <span>{opt.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="draw-controls">
            <button
              type="button"
              className={`draw-control${mode === 'draw' ? ' selected' : ''}`}
              onClick={() => setMode('draw')}
              title="Gambar batas lahan"
            >
              <Pencil size={15} />
              <span>Draw</span>
            </button>
            <button
              type="button"
              className={`draw-control${mode === 'edit' ? ' selected' : ''}`}
              onClick={() => setMode('edit')}
              disabled={!completed}
              title="Geser titik sudut poligon"
            >
              <MousePointer2 size={15} />
              <span>Edit vertices</span>
            </button>
          </div>
        </div>

        {!completed && vertices.length === 0 ? (
          <div className="map-hint">
            <span className="hint-icon">
              <Crosshair size={16} />
            </span>
            <span>
              <strong>Klik pada citra satelit untuk mulai memetakan kebun</strong>
              <small>Tambahkan minimal 3 titik mengelilingi batas petak lahan</small>
            </span>
          </div>
        ) : null}

        <button
          type="button"
          className="locate-button"
          onClick={locateUserOrDefault}
          title="Ke lokasi GPS saya (atau kembali ke kebun percontohan)"
          aria-label="Center map on current GPS location"
        >
          <LocateFixed size={17} />
        </button>
        <div className="map-zoom-note">{locationLabel}</div>
      </div>

      <div className="map-footer">
        <div className="map-status">
          <span className={`map-status-dot${completed ? ' complete' : ''}`} />
          {completed
            ? 'Poligon selesai — seret titik putih untuk menyesuaikan batas'
            : `${vertices.length} titik ditempatkan`}
          <span className="map-footer-separator" />
          <span className="map-source">
            <Globe size={13} /> {activeBasemapMeta.sourceLabel}
          </span>
        </div>
        <div className="map-footer-actions">
          <button
            type="button"
            className="text-button"
            onClick={undoVertex}
            disabled={vertices.length === 0 || completed}
          >
            <Undo2 size={14} /> Undo
          </button>
          {!completed ? (
            <button
              type="button"
              className="button button-small button-primary"
              onClick={finishDrawing}
              disabled={vertices.length < 3}
            >
              <Check size={14} /> Complete boundary
            </button>
          ) : (
            <button
              type="button"
              className="button button-small button-outline"
              onClick={() => {
                updateVertices(vertices, false);
                setMode('draw');
              }}
            >
              <Plus size={14} /> Continue drawing
            </button>
          )}
        </div>
      </div>

      {importError || apiError ? (
        <div className="map-alert" role="alert">
          <span>
            <CircleHelp size={15} /> {importError || apiError}
          </span>
          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => {
              setImportError('');
              setApiError('');
            }}
          >
            <X size={15} />
          </button>
        </div>
      ) : null}

      {completed ? (
        <div className="measurement-strip" aria-live="polite">
          <div className="measurement-label">
            <Ruler size={15} />
            <span>
              <strong>Hasil Ukur Batas Kebun</strong>
              <small>{busy ? 'Menghitung luas geodetik…' : measurementMethod}</small>
            </span>
          </div>
          {measurement ? (
            <>
              <div className="measurement-value">
                <span>Luas Lahan</span>
                <strong>
                  {formatArea(measurement.areaSqMeters)} (
                  {(measurement.areaSqMeters / 10_000).toFixed(3)} ha)
                </strong>
              </div>
              <div className="measurement-value">
                <span>Keliling</span>
                <strong>
                  {measurement.perimeterMeters.toLocaleString(undefined, {
                    maximumFractionDigits: 1,
                  })}{' '}
                  m
                </strong>
              </div>
              <div className="measurement-value">
                <span>Titik Tengah (Lat, Lng)</span>
                <strong>
                  {measurement.centroid.latitude.toFixed(5)},{' '}
                  {measurement.centroid.longitude.toFixed(5)}
                </strong>
              </div>
            </>
          ) : (
            <div className="measurement-unavailable">
              {busy ? 'Menghitung…' : 'Menunggu perhitungan'}
            </div>
          )}
          <button
            type="button"
            className="measurement-help"
            title="Perhitungan geodetik WGS84; bukan hasil pengukuran kadaster/sertifikat resmi."
          >
            <CircleHelp size={15} />
          </button>
        </div>
      ) : null}

      <div className="map-disclaimer">{activeBasemapMeta.disclaimer}</div>
    </section>
  );
}
