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
  getFarmActivities,
  createFarmActivity,
} from '../services/cropIntelligence';
import type { OfflineFarmActivity } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function FarmActivitiesScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [activities, setActivities] = useState<OfflineFarmActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getFarmActivities('current');
      setActivities(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat aktivitas pertanian');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <LoadingState message="Memuat aktivitas pertanian..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (activities.length === 0) {
    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState message="Belum ada aktivitas pertanian" />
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
          Aktivitas Pertanian
        </Text>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.actionButtonText, { color: '#fff' }]}>Tambah</Text>
        </TouchableOpacity>
      </View>

      {activities.map((a) => (
        <Card key={a.id} style={styles.card}>
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.foreground }]}>{a.category}</Text>
            <Badge variant="secondary">
              {new Date(a.activityDate).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Badge>
          </View>
          {a.description && (
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>{a.description}</Text>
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
