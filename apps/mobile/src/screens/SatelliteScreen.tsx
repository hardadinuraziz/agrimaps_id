import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import {
  getSatelliteObservations,
  createSatelliteObservation,
} from '../services/cropIntelligence';
import type { OfflineSatelliteObservation } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function SatelliteScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [observations, setObservations] = useState<OfflineSatelliteObservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSatelliteObservations('current');
      setObservations(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data satelit');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <LoadingState message="Memuat data satelit..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (observations.length === 0) {
    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState message="Belum ada data satelit" />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Observasi Satelit
        </Text>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.actionButtonText, { color: '#fff' }]}>Tambah</Text>
        </TouchableOpacity>
      </View>

      {observations.map((obs) => (
        <Card key={obs.id} style={styles.card}>
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              {new Date(obs.captureDate).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>
            <Badge
              variant={
                obs.status === 'READY' ? 'default' : obs.status === 'PROCESSING' ? 'secondary' : 'destructive'
              }
            >
              {obs.status === 'READY' ? 'Siap' : obs.status === 'PROCESSING' ? 'Sedang Diproses' : 'Gagal'}
            </Badge>
          </View>
          <View style={styles.metaRow}>
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              Sumber: {obs.source}
            </Text>
            {obs.ndvi !== null && (
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                NDVI: {obs.ndvi.toFixed(3)}
              </Text>
            )}
            {obs.cloudCover !== null && (
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                Cloud Cover: {obs.cloudCover.toFixed(1)}%
              </Text>
            )}
          </View>
        </Card>
      ))}

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  content: {
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  actionButtonText: { fontSize: 14, fontWeight: '600' },
  card: { marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  label: { fontSize: 16, fontWeight: '600' },
  metaRow: { marginTop: 4 },
  meta: { fontSize: 13, marginTop: 2 },
  bottomSpacer: { height: 20 },
});
