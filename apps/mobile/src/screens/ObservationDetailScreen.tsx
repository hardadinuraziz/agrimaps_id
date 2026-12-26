import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { observationRepository } from '../services/repositories';
import type { OfflineObservation } from '../types/offline';
import { Button } from '../components/ui/Button';
import { PhotoPreview } from '../components/ui/PhotoPreview';
import { ObservationTypeBadge } from '../components/ui/ObservationTypeBadge';
import { useTheme } from '../theme/ThemeProvider';

type Props = {
  navigation: NativeStackNavigationProp<
    RootStackParamList,
    'ObservationDetail'
  >;
  route: {
    params: { observationId: string };
  };
};

export default function ObservationDetailScreen({
  navigation,
  route,
}: Props) {
  const { observationId } = route.params;
  const { colors } = useTheme();
  const [observation, setObservation] = useState<OfflineObservation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const obs = await observationRepository.getById(observationId);
      if (obs) {
        setObservation(obs);
      } else {
        setError('Observasi tidak ditemukan');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load observation');
    } finally {
      setLoading(false);
    }
  }, [observationId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleEdit = () => {
    if (!observation) return;
    navigation.navigate('ObservationForm', {
      fieldId: observation.fieldId,
      fieldName: 'Lapangan',
    });
  };

  const handleDelete = async () => {
    if (!observation) return;
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Hapus Observasi',
        'Apakah Anda yakin ingin menghapus observasi ini?',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Hapus', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (!confirmed) return;
    try {
      await observationRepository.softDelete(observation.id);
      navigation.goBack();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menghapus observasi',
      );
    }
  };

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
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
    },
    backButton: {
      padding: 8,
    },
    backText: {
      fontSize: 20,
      color: '#64748b',
    },
    headerContent: {
      flex: 1,
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: '#0f172a',
      marginBottom: 8,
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
    detailRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: '#f1f5f9',
    },
    detailLabel: {
      fontSize: 14,
      color: '#64748b',
    },
    detailValue: {
      fontSize: 14,
      color: '#0f172a',
      fontWeight: '600',
    },
    actions: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 8,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    editButton: {
      backgroundColor: '#fff',
      borderWidth: 1,
      borderColor: colors.border,
    },
    deleteButton: {
      backgroundColor: '#fef2f2',
      borderWidth: 1,
      borderColor: '#fecaca',
    },
    actionButtonText: {
      fontSize: 14,
      fontWeight: '600',
    },
    bottomSpacer: {
      height: 20,
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    errorText: {
      color: '#dc2626',
      fontSize: 14,
      textAlign: 'center',
    },
  });

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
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

  const obs = observation!;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{obs.observationType}</Text>
          <ObservationTypeBadge observationType={obs.observationType} />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Detail</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Jenis</Text>
          <Text style={styles.detailValue}>{obs.observationType}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Status Sinkronisasi</Text>
          <Text style={[
            styles.detailValue,
            obs.syncStatus === 'synced'
              ? { color: '#059669' }
              : { color: '#64748b' },
          ]}>
            {obs.syncStatus}
          </Text>
        </View>
        {obs.notes && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Catatan</Text>
            <Text style={styles.detailValue}>{obs.notes}</Text>
          </View>
        )}
        {obs.gpsLat != null && obs.gpsLon != null && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Lokasi GPS</Text>
            <Text style={styles.detailValue}>
              {obs.gpsLat.toFixed(5)}, {obs.gpsLon.toFixed(5)}
            </Text>
          </View>
        )}
        {obs.gpsAccuracy != null && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Akurasi GPS</Text>
            <Text style={styles.detailValue}>{obs.gpsAccuracy.toFixed(1)} m</Text>
          </View>
        )}
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Dibuat pada</Text>
          <Text style={styles.detailValue}>{obs.createdAt ?? '—'}</Text>
        </View>
      </View>

      {obs.photoUri && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Foto</Text>
          <PhotoPreview uri={obs.photoUri} onPress={() => {}} showDelete={false} />
        </View>
      )}

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={handleEdit}
          activeOpacity={0.7}
        >
          <Text style={styles.actionButtonText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={handleDelete}
          activeOpacity={0.7}
        >
          <Text style={styles.actionButtonText}>Hapus</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}
