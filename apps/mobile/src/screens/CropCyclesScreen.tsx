import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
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
  getCropCycles,
  createCropCycle,
} from '../services/cropIntelligence';
import type { OfflineCropCycle } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function CropCyclesScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [cycles, setCycles] = useState<OfflineCropCycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getCropCycles('current');
      setCycles(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat siklus tanam');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <LoadingState message="Memuat siklus tanam..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (cycles.length === 0) {
    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState message="Belum ada siklus tanam" />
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
          Siklus Tanam
        </Text>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.actionButtonText, { color: '#fff' }]}>Tambah</Text>
        </TouchableOpacity>
      </View>

      {cycles.map((c) => (
        <Card key={c.id} style={styles.card}>
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.foreground }]}>{c.name}</Text>
            <Badge variant="secondary">{c.status === 'planning' ? 'Perencanaan' : c.status === 'planting' ? 'Penanaman' : c.status === 'growing' ? 'Pertumbuhan' : c.status === 'harvesting' ? 'Panen' : 'Selesai'}</Badge>
          </View>
          {c.plantingDate && (
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              Ditanam: {new Date(c.plantingDate).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>
          )}
          {c.expectedHarvest && (
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              Estimasi Panen: {new Date(c.expectedHarvest).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>
          )}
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
  meta: { fontSize: 13, marginTop: 2 },
  bottomSpacer: { height: 20 },
});
