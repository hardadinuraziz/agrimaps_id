import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { observationRepository } from '../services/repositories';
import type { OfflineObservation } from '../types/offline';
import { ObservationCard } from '../components/ui/ObservationCard';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { Button } from '../components/ui/Button';

type Props = {
  navigation: NativeStackNavigationProp<
    RootStackParamList,
    'ObservationsList'
  >;
  route: {
    params: { fieldId: string; fieldName: string };
  };
};

export default function ObservationsListScreen({
  navigation,
  route,
}: Props) {
  const { fieldId, fieldName } = route.params;
  const [observations, setObservations] = useState<OfflineObservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await observationRepository.getAll(fieldId);
      setObservations(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load observations');
    } finally {
      setLoading(false);
    }
  }, [fieldId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = () => {
    navigation.navigate('ObservationForm', { fieldId, fieldName });
  };

  const handlePress = (item: OfflineObservation) => {
    navigation.navigate('ObservationDetail', { observationId: item.id });
  };

  const renderItem = ({ item }: { item: OfflineObservation }) => {
    return (
      <ObservationCard
        item={{
          id: item.id,
          fieldId: item.fieldId,
          observationType: item.observationType,
          observationTypeLabel: item.observationType,
          gpsLat: item.gpsLat,
          gpsLon: item.gpsLon,
          photoUri: item.photoUri,
          notes: item.notes,
          createdAt: item.createdAt,
          syncStatus: item.syncStatus,
        }}
        onPress={handlePress}
      />
    );
  };

  if (loading) {
    return <LoadingState message="Memuat observasi..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (observations.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <EmptyState message="Belum ada observasi untuk lapangan ini" />
        <TouchableOpacity
          style={styles.addButton}
          onPress={handleAdd}
          activeOpacity={0.7}
        >
          <Text style={styles.addButtonText}>Tambah Observasi</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{fieldName}</Text>
        <Text style={styles.headerSubtitle}>Observasi Lapangan</Text>
      </View>
      <FlatList
        data={observations}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <EmptyState message="Belum ada observasi" />
            <TouchableOpacity
              style={styles.addButton}
              onPress={handleAdd}
              activeOpacity={0.7}
            >
              <Text style={styles.addButtonText}>Tambah Observasi</Text>
            </TouchableOpacity>
          </View>
        }
      />
      <TouchableOpacity
        style={styles.fab}
        onPress={handleAdd}
        activeOpacity={0.7}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  header: {
    padding: 16,
    paddingBottom: 8,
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
  listContent: {
    padding: 16,
    paddingBottom: 90,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  addButton: {
    marginTop: 16,
    backgroundColor: '#059669',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  fabText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '700',
  },
});
