import { NativeModules, Platform } from 'react-native';
import type { LatLng, MeasurementResult, Polygon } from '../types/navigation';
import { measurePolygon, computeArea, computePerimeter } from './geometry';

type NativeGisModule = {
  measurePolygon: (coords: Array<[number, number]>) => MeasurementResult;
  computeArea: (coords: Array<[number, number]>) => number;
  computePerimeter: (coords: Array<[number, number]>) => number;
  isPointInPolygon: (
    point: [number, number],
    polygon: Array<[number, number]>,
  ) => boolean;
};

const LINKING_ERROR =
  'Native GIS module is not available. Verify the native module is linked and rebuilt.';

function getNativeModule(): NativeGisModule | null {
  if (Platform.OS !== 'android') return null;
  const { AgriMapGisModule } = NativeModules as {
    AgriMapGisModule?: NativeGisModule;
  };
  return AgriMapGisModule ?? null;
}

const native = getNativeModule();

/**
 * Polygon GIS bridge. Uses the native Kotlin module (Android) when available,
 * and falls back to the JavaScript geometry implementation otherwise.
 */
const GisBridge = {
  isNative: Boolean(native),

  measurePolygon(polygon: Polygon): MeasurementResult {
    if (native) {
      return native.measurePolygon(
        polygon.map((p) => [p.longitude, p.latitude] as [number, number]),
      );
    }
    return measurePolygon(polygon);
  },

  computeArea(polygon: Polygon): number {
    if (native) {
      return native.computeArea(
        polygon.map((p) => [p.longitude, p.latitude] as [number, number]),
      );
    }
    return computeArea(polygon);
  },

  computePerimeter(polygon: Polygon): number {
    if (native) {
      return native.computePerimeter(
        polygon.map((p) => [p.longitude, p.latitude] as [number, number]),
      );
    }
    return computePerimeter(polygon);
  },

  isPointInPolygon(point: LatLng, polygon: Polygon): boolean {
    if (native) {
      return native.isPointInPolygon(
        [point.longitude, point.latitude],
        polygon.map((p) => [p.longitude, p.latitude] as [number, number]),
      );
    }
    // Fallback ray-casting
    const { pointInPolygon } = require('./geometry');
    return pointInPolygon(point, polygon);
  },

  getNativeError(): string {
    return LINKING_ERROR;
  },
};

export default GisBridge;
