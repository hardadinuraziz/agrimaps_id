import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { observationRepository } from '../services/repositories';
import { CameraService } from '../services/camera';
import type { OfflineObservation, ObservationFormInput } from '../types/offline';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { PhotoPreview } from '../components/ui/PhotoPreview';
import { ObservationTypeBadge } from '../components/ui/ObservationTypeBadge';
import { useTheme } from '../theme/ThemeProvider';
import { formatDate } from '../lib/utils';

type Props = {
  navigation: NativeStackNavigationProp<
    RootStackParamList,
    'ObservationForm'
  >;
  route: {
    params: { fieldId: string; fieldName: string };
  };
};

const OBSERVATION_TYPES: Array<{
  value: OfflineObservation['observationType'];
  label: string;
}> = [
  { value: 'crop_health', label: 'Kesehatan Tanaman' },
  { value: 'pest_disease', label: 'Hama dan Penyakit' },
  { value: 'worker_activity', label: 'Aktivitas Pekerja' },
];

export default function ObservationFormScreen({
  navigation,
  route,
}: Props) {
  const { fieldId, fieldName } = route.params;
  const { colors } = useTheme();
  const [observationType, setObservationType] = useState<OfflineObservation['observationType']>('crop_health');
  const [notes, setNotes] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [gps, setGps] = useState<{ latitude: number; longitude: number; accuracy?: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const captureGps = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    setGpsLoading(true);
    try {
      const { Geolocation } = require('react-native-geolocation-service');
      const position = await new Promise<any>((resolve, reject) => {
        Geolocation.getCurrentPosition(
          (pos: any) => resolve(pos),
          (err: any) => reject(err),
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
        );
      });
      setGps({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
      });
    } catch {
      setError('Gagal mendapatkan lokasi GPS. Pastikan izin lokasi diberikan.');
    } finally {
      setGpsLoading(false);
    }
  }, []);

  const capturePhoto = useCallback(async () => {
    try {
      const result = await CameraService.capturePhoto({
        maxWidth: 1920,
        maxHeight: 1920,
        quality: 0.8,
      });
      if (result) {
        setPhotoUri(result.uri);
      }
    } catch {
      setError('Gagal mengambil foto. Pastikan izin kamera diberikan.');
    }
  }, []);

  const removePhoto = useCallback(() => {
    setPhotoUri(null);
  }, []);

  const save = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const input: ObservationFormInput = {
        fieldId,
        observationType,
        gpsLat: gps?.latitude ?? null,
        gpsLon: gps?.longitude ?? null,
        gpsAccuracy: gps?.accuracy ?? null,
        photoUri,
        notes: notes || undefined,
      };

      await observationRepository.create({
        fieldId: input.fieldId,
        observationType: input.observationType,
        gpsLat: input.gpsLat,
        gpsLon: input.gpsLon,
        gpsAccuracy: input.gpsAccuracy,
        photoUri: input.photoUri,
        notes: input.notes,
        createdAt: new Date().toISOString(),
      });

      navigation.goBack();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan observasi',
      );
    } finally {
      setLoading(false);
    }
  }, [fieldId, observationType, gps, photoUri, notes]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Menyimpan...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>



{fieldName}</Text>
        <Text style={styles.headerSubtitle}>Tambah Observasi Lapangan</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Jenis Observasi</Text>
        <View style={styles.typeSelector}>
          {OBSERVATION_TYPES.map((t) => (
            <TouchableOpacity
              key={t.value}
              style={[
                styles.typeButton,
                observationType === t.value
                  ? { backgroundColor: colors.primary, borderColor: colors.primary }
                  : { backgroundColor: '#fff', borderColor: colors.border },
              ]}
              onPress={() => setObservationType(t.value)}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.typeLabel,
                observationType === t.value ? { color: '#fff' } : { color: colors.foreground },
              ]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Catatan</Text>
        <Input
          value={notes}
          onChangeText={setNotes}
          placeholder="Catatan observasi (misal: daun menguning, hama pada batang)"
          style={{ marginBottom: 0 }}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Lokasi GPS</Text>
        <View style={styles.gpsRow}>
          <TouchableOpacity
            style={[styles.gpsButton, gpsLoading && styles.gpsButtonLoading]}
            onPress={captureGps}
            activeOpacity={0.7}
            disabled={gpsLoading}
          >
            {gpsLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={[styles.gpsButtonText, { color: colors.primary }]}>
                {gps ? 'Lokasi Diperoleh' : 'Ambil Lokasi GPS'}
              </Text>
            )}
          </TouchableOpacity>
          {gps && (
            <View style={styles.gpsInfo}>
              <Text style={styles.gpsLabel}>GPS</Text>
              <Text style={styles.gpsValue}>
                {gps.latitude.toFixed(5)}, {gps.longitude.toFixed(5)}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Foto</Text>
        <View style={styles.photoRow}>
          <TouchableOpacity
            style={styles.cameraButton}
            onPress={capturePhoto}
            activeOpacity={0.7}
          >
            <Text style={styles.cameraButtonText}>📷</Text>
          </TouchableOpacity>
          {photoUri && (
            <View style={styles.photoPreviewContainer}>
              <PhotoPreview uri={photoUri} onDelete={removePhoto} showDelete />
            </View>
          )}
        </View>
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.saveButton, loading && styles.saveButtonDisabled]}
        onPress={save}
        activeOpacity={0.7}
        disabled={loading}
      >
        <Text style={styles.saveButtonText}>Simpan Observasi</Text>
      </TouchableOpacity>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  content: {
    padding: 16,
    paddingBottom: 100,
  },
  header: {
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 12,
  },
  typeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 100,
  },
  typeLabel: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  gpsButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#059669',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 120,
  },
  gpsButtonLoading: {
    opacity: 0.6,
  },
  gpsButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  gpsInfo: {
    flex: 1,
  },
  gpsLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  gpsValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cameraButton: {
    width: 72,
    height: 72,
    borderWidth: 2,
    borderColor: '#059669',
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0fdf4',
  },
  cameraButtonText: {
    fontSize: 24,
  },
  photoPreviewContainer: {
    position: 'relative',
  },
  errorContainer: {
    padding: 8,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    marginTop: 8,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 13,
    textAlign: 'center',
  },
  saveButton: {
    backgroundColor: '#059669',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 8,
    color: '#64748b',
  },
});
