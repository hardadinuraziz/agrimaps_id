import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList, Field, LatLng } from '../types/navigation';
import { MapViewComponent } from '../components/ui/MapView';
import api from '../services/api';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from '../components/ui/Button';

const DEFAULT_CENTER: LatLng = { latitude: -6.2088, longitude: 106.8456 };

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'FieldMap'>;
  route: { params: { fieldId: string; fieldName: string } };
};

function parseBoundary(boundary: string | null): LatLng[] {
  if (!boundary) return [];
  try {
    const parsed = JSON.parse(boundary);
    const coords = parsed?.geometry?.coordinates?.[0] ?? parsed?.coordinates?.[0];
    if (!coords || coords.length < 3) return [];
    return coords.slice(0, -1).map((c: number[]) => ({
      latitude: c[1],
      longitude: c[0],
    }));
  } catch {
    return [];
  }
}

export default function FieldMapScreen({ navigation, route }: Props) {
  const { fieldId, fieldName } = route.params;
  const { colors } = useTheme();
  const [field, setField] = useState<Field | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mapType, setMapType] = useState<'standard' | 'satellite' | 'hybrid' | 'terrain'>('standard');

  useEffect(() => {
    let active = true;
    api
      .getField(fieldId)
      .then((data) => {
        if (active) {
          setField(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load field');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [fieldId]);

  const boundary = useMemo(() => {
    if (!field?.boundary) return [];
    return field.boundary;
  }, [field?.boundary]);

  const region = useMemo(() => {
    if (boundary.length > 0) {
      const lats = boundary.map((p) => p.latitude);
      const lons = boundary.map((p) => p.longitude);
      const centerLat = (Math.max(...lats) + Math.min(...lats)) / 2;
      const centerLon = (Math.max(...lons) + Math.min(...lons)) / 2;
      const latDelta = Math.max(...lats) - Math.min(...lats) + 0.002;
      const lonDelta = Math.max(...lons) - Math.min(...lons) + 0.002;
      return {
        latitude: centerLat,
        longitude: centerLon,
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
  }, [boundary]);

  const markers = useMemo(() => {
    if (boundary.length === 0) return [];
    return boundary.map((p, i) => ({
      id: `vertex-${i}`,
      coordinate: p,
      title: `Vertex ${i + 1}`,
    }));
  }, [boundary]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#059669" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapViewComponent
        style={styles.map}
        region={region}
        markers={markers}
        polygons={[
          ...(boundary.length > 0 ? [{ id: 'field', coordinates: [...boundary, boundary[0]], fillColor: '#16a34a33', strokeColor: '#16a34a', strokeWidth: 2 }] : []),
        ]}
        onPress={(coordinate) => {
          // Map press captured for future use
        }}
        showsUserLocation
        mapType={mapType}
      />

      <View style={styles.mapControls}>
        {['standard', 'satellite', 'hybrid', 'terrain'].map((type) => (
          <TouchableOpacity
            key={type}
            style={[styles.layerButton, mapType === type && styles.layerButtonActive]}
            onPress={() => setMapType(type as any)}
            activeOpacity={0.7}
          >
            <Text style={[styles.layerButtonText, { color: mapType === type ? colors.primary : colors.mutedForeground }]}>
              {type}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.infoPanel}>
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>{field?.name ?? fieldName}</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Status</Text>
            <Text style={styles.infoValue}>{field?.status ?? '—'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Vertices</Text>
            <Text style={styles.infoValue}>{boundary.length}</Text>
          </View>
          {field?.areaHectares && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Luas</Text>
              <Text style={styles.infoValue}>{Number(field.areaHectares).toFixed(4)} ha</Text>
            </View>
          )}
          {field?.perimeterMeters && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Keliling</Text>
              <Text style={styles.infoValue}>{Number(field.perimeterMeters).toFixed(2)} m</Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          style={styles.editButton}
          onPress={() =>
            navigation.navigate('PolygonDraw', {
              farmId: 'current',
              fieldId: field?.id,
            })
          }
          activeOpacity={0.7}
        >
          <Text style={styles.editButtonText}>Edit Batasan</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  mapControls: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    zIndex: 50,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
  },
  layerButton: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  layerButtonActive: {
    backgroundColor: '#dcfce7',
    borderColor: '#059669',
  },
  layerButtonText: {
    fontSize: 11,
    fontWeight: '600',
  },
  infoPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 8,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  infoLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  editButton: {
    backgroundColor: '#059669',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  editButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
  },
});
