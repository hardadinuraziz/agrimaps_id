import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import MapView, {
  Marker,
  Polyline,
  Polygon as RNPolygon,
  Circle,
  PROVIDER_GOOGLE,
} from 'react-native-maps';
import { useTheme } from '../../theme/ThemeProvider';
import type { LatLng } from '../../types/navigation';

type MapViewProps = {
  style?: any;
  region: { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
  markers?: Array<{ id: string; coordinate: LatLng; title?: string; description?: string; color?: string }>;
  polylines?: Array<{ id: string; coordinates: LatLng[]; color?: string; width?: number }>;
  polygons?: Array<{ id: string; coordinates: LatLng[]; fillColor?: string; strokeColor?: string; strokeWidth?: number }>;
  circles?: Array<{ id: string; center: LatLng; radius: number; fillColor?: string; strokeColor?: string; strokeWidth?: number }>;
  onPress?: (coordinate: LatLng) => void;
  onMarkerPress?: (id: string) => void;
  showsUserLocation?: boolean;
  followsUserLocation?: boolean;
  zoomEnabled?: boolean;
  scrollEnabled?: boolean;
  rotateEnabled?: boolean;
  pitchEnabled?: boolean;
  mapType?: 'standard' | 'satellite' | 'hybrid' | 'terrain';
  loading?: boolean;
  loadingMessage?: string;
};

const MAP_TYPE_MAP: Record<string, 'standard' | 'satellite' | 'hybrid' | 'terrain' | 'none'> = {
  standard: 'standard',
  satellite: 'satellite',
  hybrid: 'hybrid',
  terrain: 'terrain',
};

export function MapViewComponent({
  style,
  region,
  markers = [],
  polylines = [],
  polygons = [],
  circles = [],
  onPress,
  onMarkerPress,
  showsUserLocation = true,
  followsUserLocation = false,
  zoomEnabled = true,
  scrollEnabled = true,
  rotateEnabled = false,
  pitchEnabled = false,
  mapType = 'standard',
  loading = false,
  loadingMessage = 'Memuat peta...',
}: MapViewProps) {
  const { colors } = useTheme();

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContent}>
          <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>{loadingMessage}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={region}
        showsUserLocation={showsUserLocation}
        followsUserLocation={followsUserLocation}
        zoomEnabled={zoomEnabled}
        scrollEnabled={scrollEnabled}
        rotateEnabled={rotateEnabled}
        pitchEnabled={pitchEnabled}
        mapType={MAP_TYPE_MAP[mapType] ?? 'standard'}
        onPress={onPress ? (e) => onPress({ latitude: e.nativeEvent.coordinate.latitude, longitude: e.nativeEvent.coordinate.longitude }) : undefined}
      >
        {markers.map((m) => (
          <Marker
            key={m.id}
            coordinate={{ latitude: m.coordinate.latitude, longitude: m.coordinate.longitude }}
            title={m.title}
            description={m.description}
            pinColor={m.color || colors.primary}
            onPress={() => onMarkerPress?.(m.id)}
          />
        ))}
        {polylines.map((p) => (
          <Polyline
            key={p.id}
            coordinates={p.coordinates.map((c) => ({ latitude: c.latitude, longitude: c.longitude }))}
            strokeColor={p.color || colors.primary}
            strokeWidth={p.width ?? 3}
          />
        ))}
        {polygons.map((p) => (
          <RNPolygon
            key={p.id}
            coordinates={p.coordinates.map((c) => ({ latitude: c.latitude, longitude: c.longitude }))}
            fillColor={p.fillColor || `${colors.primary}33`}
            strokeColor={p.strokeColor || colors.primary}
            strokeWidth={p.strokeWidth ?? 2}
          />
        ))}
        {circles.map((c) => (
          <Circle
            key={c.id}
            center={{ latitude: c.center.latitude, longitude: c.center.longitude }}
            radius={c.radius}
            fillColor={c.fillColor || `${colors.primary}33`}
            strokeColor={c.strokeColor || colors.primary}
            strokeWidth={c.strokeWidth ?? 2}
          />
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContent: {
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
  },
});

export default MapViewComponent;
