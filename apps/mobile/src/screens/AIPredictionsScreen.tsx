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
  getAIPredictions,
  createAIPrediction,
} from '../services/cropIntelligence';
import type { OfflineAIPrediction } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function AIPredictionsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [predictions, setPredictions] = useState<OfflineAIPrediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAIPredictions('current');
      setPredictions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat prediksi AI');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <LoadingState message="Memuat prediksi AI..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (predictions.length === 0) {
    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState message="Belum ada prediksi AI" />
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
          Prediksi AI
        </Text>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.actionButtonText, { color: '#fff' }]}>Tambah</Text>
        </TouchableOpacity>
      </View>

      {predictions.map((pred) => (
        <Card key={pred.id} style={styles.card}>
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.foreground }]}>{pred.type}</Text>
            <Badge
              variant={
                pred.status === 'completed' ? 'default' : pred.status === 'failed' ? 'destructive' : 'secondary'
              }
            >
              {pred.status === 'completed' ? 'Selesai' : pred.status === 'failed' ? 'Gagal' : 'Menunggu'}
            </Badge>
          </View>
          {pred.confidence !== null && (
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              Confidence: {(pred.confidence * 100).toFixed(1)}%
            </Text>
          )}
          <Text style={[styles.meta, { color: colors.mutedForeground }]}>
            {new Date(pred.createdAt ?? '').toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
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
