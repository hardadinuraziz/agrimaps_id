import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList, LatLng, Polygon } from '../types/navigation';
import { MapViewComponent } from '../components/ui/MapView';
import { PolygonEditor } from '../components/ui/PolygonEditor';
import { GISLayers } from '../components/ui/GISLayers';
import { DistanceMeasurement } from '../components/ui/DistanceMeasurement';
import { CoordinateDisplay } from '../components/ui/CoordinateDisplay';
import { GeoJSONImportExport } from '../components/ui/GeoJSONImportExport';
import { measurePolygon, computeCentroid } from '../services/geometry';
import { Button } from '../components/ui/Button';
import { useTheme } from '../theme/ThemeProvider';

const DEFAULT_CENTER: LatLng = { latitude: -6.2088, longitude: 106.8456 };

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function AdvancedMapScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [mapType, setMapType] = useState<'standard' | 'satellite' | 'hybrid' | 'terrain'>('standard');
  const [points, setPoints] = useState<LatLng[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [pointA, setPointA] = useState<LatLng | null>(null);
  const [pointB, setPointB] = useState<LatLng | null>(null);
  const [selectedCoordinate, setSelectedCoordinate] = useState<LatLng | null>(null);

  const measurement = useMemo(() => {
    if (points.length < 3) return null;
    return measurePolygon(points);
  }, [points]);

  const centroid = useMemo(() => {
    if (points.length === 0) return null;
    return computeCentroid(points);
  }, [points]);

  const region = useMemo(() => {
    if (points.length > 0 && centroid) {
      const lats = points.map((p) => p.latitude);
      const lons = points.map((p) => p.longitude);
      const latDelta = Math.max(...lats) - Math.min(...lats) + 0.002;
      const lonDelta = Math.max(...lons) - Math.min(...lons) + 0.002;
      return {
        latitude: centroid.latitude,
        longitude: centroid.longitude,
        latitudeDelta: Math.max(latDelta, 0.002),
        longitudeDelta: Math.max(lonDelta, 0.002),
      };
    }
    return {
      latitude: DEFAULT_CENTER.latitude,
      longitude: DEFAULT_CENTER.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };
  }, [points, centroid]);

  const handleMapPress = useCallback(
    (coordinate: LatLng) => {
      setSelectedCoordinate(coordinate);
      if (isDrawing) {
        setPoints((prev) => [...prev, coordinate]);
      } else if (pointA === null) {
        setPointA(coordinate);
        setPointB(null);
      } else if (pointB === null) {
        setPointB(coordinate);
      } else {
        setPointA(coordinate);
        setPointB(null);
      }
    },
    [isDrawing, pointA, pointB],
  );

  const handleUndo = useCallback(() => {
    setPoints((prev) => prev.slice(0, -1));
  }, []);

  const handleClear = useCallback(() => {
    setPoints([]);
  }, []);

  const handleSetPointA = useCallback((coordinate: LatLng) => {
    setPointA(coordinate);
  }, []);

  const handleSetPointB = useCallback((coordinate: LatLng) => {
    setPointB(coordinate);
  }, []);

  const handleClearDistance = useCallback(() => {
    setPointA(null);
    setPointB(null);
  }, []);

  const handleAddPoint = useCallback((coordinate: LatLng) => {
    setPoints((prev) => [...prev, coordinate]);
  }, []);

  const handleSave = useCallback(() => {
    if (points.length < 3) return;
    navigation.navigate('ObservationForm', {
      fieldId: 'gis_field',
      fieldName: 'Lapangan dari Peta',
    });
  }, [points.length, navigation]);

  const handleFitToPolygon = useCallback(() => {
    if (centroid && points.length > 0) {
      // Region already fits; hook for future map camera animation
    }
  }, [centroid, points.length]);

  const polygonCoordinates: Polygon = useMemo(() => {
    if (points.length === 0) return [];
    return [...points, points[0]];
  }, [points]);

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    map: {
      ...StyleSheet.absoluteFillObject,
    },
    layerPanel: {
      position: 'absolute',
      top: 16,
      right: 16,
      zIndex: 50,
    },
    coordinatePanel: {
      position: 'absolute',
      bottom: 260,
      left: 16,
      zIndex: 50,
    },
    bottomSheet: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: colors.card,
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      padding: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -2 },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
      elevation: 8,
      maxHeight: '70%',
    },
    bottomSheetHandle: {
      width: 32,
      height: 4,
      borderRadius: 2,
      backgroundColor: '#cbd5e1',
      alignSelf: 'center',
      marginBottom: 12,
    },
    divider: {
      height: 1,
      backgroundColor: '#f1f5f9',
      marginVertical: 12,
    },
    actionRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 12,
    },
    fitButton: {
      flex: 1,
    },
    closeButton: {
      padding: 8,
    },
    closeButtonText: {
      fontSize: 13,
      color: '#64748b',
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="default" />
      <MapViewComponent
        style={styles.map}
        region={region}
        markers={[
          ...(pointA ? [{ id: 'pointA', coordinate: pointA, title: 'Titik A', color: '#ef4444' }] : []),
          ...(pointB ? [{ id: 'pointB', coordinate: pointB, title: 'Titik B', color: '#2563eb' }] : []),
          ...(selectedCoordinate ? [{ id: 'selected', coordinate: selectedCoordinate, title: 'Terpilih', color: '#059669' }] : []),
        ]}
        polylines={[
          ...(pointA && pointB ? [{ id: 'distance', coordinates: [pointA, pointB], color: '#2563eb', width: 2 }] : []),
        ]}
        polygons={[
          ...(points.length > 0 ? [{ id: 'field', coordinates: polygonCoordinates, fillColor: '#16a34a33', strokeColor: '#16a34a', strokeWidth: 2 }] : []),
        ]}
        onPress={handleMapPress}
        showsUserLocation
        mapType={mapType}
      />

      <View style={styles.layerPanel}>
        <GISLayers mapType={mapType} onMapTypeChange={setMapType} />
      </View>

      <View style={styles.coordinatePanel}>
        <CoordinateDisplay coordinate={selectedCoordinate ?? pointA ?? null} />
      </View>

      <View style={styles.bottomSheet}>
        <View style={styles.bottomSheetHandle} />
        <PolygonEditor
          points={points}
          onPointsChange={setPoints}
          onAddPoint={handleAddPoint}
          onUndo={handleUndo}
          onClear={handleClear}
          isDrawing={isDrawing}
          setIsDrawing={setIsDrawing}
          measurement={{
            areaHectares: measurement?.areaHectares ?? 0,
            perimeterMeters: measurement?.perimeterMeters ?? 0,
          }}
          saving={false}
          onSave={handleSave}
        />

        <View style={styles.divider} />

        <DistanceMeasurement
          pointA={pointA}
          pointB={pointB}
          onSetPointA={handleSetPointA}
          onSetPointB={handleSetPointB}
          onClear={handleClearDistance}
        />

        <View style={styles.divider} />

        <GeoJSONImportExport
          points={points}
          onImport={(importedPoints) => setPoints(importedPoints)}
          onExport={(geojson) => {
            // GeoJSON exported - could copy to clipboard or share
          }}
          exporting={false}
        />

        <View style={styles.actionRow}>
          <Button
            variant="outline"
            onPress={handleFitToPolygon}
            style={styles.fitButton}
          >
            Pasang ke Poligon
          </Button>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Text style={styles.closeButtonText}>Tutup</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
