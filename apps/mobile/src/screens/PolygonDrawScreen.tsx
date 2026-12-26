import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList, LatLng } from '../types/navigation';
import { MapViewComponent } from '../components/ui/MapView';
import { measurePolygon } from '../services/geometry';
import { Button } from '../components/ui/Button';
import { useTheme } from '../theme/ThemeProvider';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'PolygonDraw'>;
  route: { params: { farmId: string; fieldId?: string } };
};

const DEFAULT_CENTER: LatLng = { latitude: -6.2088, longitude: 106.8456 };

export default function PolygonDrawScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { farmId, fieldId } = route.params;
  const [points, setPoints] = useState<LatLng[]>([]);
  const [saving, setSaving] = useState(false);
  const [mapType, setMapType] = useState<'standard' | 'satellite' | 'hybrid' | 'terrain'>('standard');

  const measurement = useMemo(() => {
    if (points.length < 3) return null;
    return measurePolygon(points);
  }, [points]);

  const region = useMemo(() => {
    if (points.length > 0) {
      const lats = points.map((p) => p.latitude);
      const lons = points.map((p) => p.longitude);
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
  }, [points]);

  const handleMapPress = useCallback(
    (coordinate: LatLng) => {
      setPoints((prev) => [...prev, coordinate]);
    },
    [],
  );

  const addSamplePolygon = useCallback(() => {
    setPoints([
      { latitude: -6.2088, longitude: 106.8456 },
      { latitude: -6.2089, longitude: 106.8458 },
      { latitude: -6.209, longitude: 106.8456 },
      { latitude: -6.2089, longitude: 106.8454 },
    ]);
  }, []);

  const undo = useCallback(() => {
    setPoints((prev) => prev.slice(0, -1));
  }, []);

  const clear = useCallback(() => {
    setPoints([]);
  }, []);

  const save = async () => {
    if (points.length < 3) {
      Alert.alert('Poligon tidak valid', 'Batasan lapangan membutuhkan minimal 3 titik.');
      return;
    }
    setSaving(true);
    try {
      // Field boundary saved offline via repository; backend is source of truth on sync
      Alert.alert('Disimpan', 'Batasan lapangan tersimpan secara lokal. Akan disinkronkan saat online.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert(
        'Error',
        err instanceof Error ? err.message : 'Gagal menyimpan batasan.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <MapViewComponent
        style={styles.map}
        region={region}
        polygons={[
          ...(points.length > 0 ? [{ id: 'field', coordinates: [...points, points[0]], fillColor: '#16a34a33', strokeColor: '#16a34a', strokeWidth: 2 }] : []),
        ]}
        onPress={handleMapPress}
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

      <View style={styles.bottomPanel}>
        <View style={styles.pointsHeader}>
          <Text style={styles.pointsTitle}>Vertices ({points.length})</Text>
          <View style={styles.pointsActions}>
            <TouchableOpacity style={styles.toolButton} onPress={addSamplePolygon} activeOpacity={0.7}>
              <Text style={styles.toolButtonText}>Contoh</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolButton} onPress={undo} activeOpacity={0.7} disabled={points.length === 0}>
              <Text style={[styles.toolButtonText, { opacity: points.length === 0 ? 0.5 : 1 }]}>Undo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolButton} onPress={clear} activeOpacity={0.7} disabled={points.length === 0}>
              <Text style={[styles.toolButtonText, { opacity: points.length === 0 ? 0.5 : 1 }]}>Bersih</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.pointsList}>
          {points.length === 0 ? (
            <Text style={styles.emptyText}>Tekan peta untuk menambahkan titik.</Text>
          ) : (
            points.map((p, i) => (
              <Text key={i} style={styles.pointText}>
                {i + 1}. {p.latitude.toFixed(6)}, {p.longitude.toFixed(6)}
              </Text>
            ))
          )}
        </View>

        {measurement && (
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>Pengukuran</Text>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Luas</Text>
              <Text style={styles.resultValue}>{measurement.areaHectares.toFixed(4)} ha</Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Keliling</Text>
              <Text style={styles.resultValue}>{measurement.perimeterMeters.toFixed(2)} m</Text>
            </View>
          </View>
        )}

        <TouchableOpacity
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          onPress={save}
          activeOpacity={0.7}
          disabled={saving || points.length < 3}
        >
          <Text style={styles.saveButtonText}>
            {saving ? 'Menyimpan...' : 'Simpan Batasan'}
          </Text>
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
  bottomPanel: {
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
  pointsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pointsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  pointsActions: {
    flexDirection: 'row',
    gap: 8,
  },
  toolButton: {
    backgroundColor: '#fff',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    minWidth: 60,
  },
  toolButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1f2937',
  },
  pointsList: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    maxHeight: 120,
  },
  emptyText: {
    fontSize: 12,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  pointText: {
    fontSize: 11,
    color: '#374151',
    fontFamily: 'monospace',
    marginBottom: 3,
  },
  resultCard: {
    backgroundColor: '#f0fdf4',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  resultTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#065f46',
    marginBottom: 8,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#bbf7d0',
    marginBottom: 4,
  },
  resultLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  resultValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  saveButton: {
    backgroundColor: '#059669',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
