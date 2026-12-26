import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { listPlanChanges, formatMoney } from '../services/billing';
import type { PlanChange } from '../services/billing';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params: { subscriptionId: string };
  };
};

export default function PlanChangesScreen({
  navigation,
  route,
}: Props) {
  const { subscriptionId } = route.params;
  const { colors } = useTheme();
  const [changes, setChanges] = useState<PlanChange[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listPlanChanges(subscriptionId);
      setChanges(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat riwayat perubahan paket');
    } finally {
      setLoading(false);
    }
  }, [subscriptionId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <LoadingState message="Memuat riwayat perubahan paket..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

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
          <Text style={styles.headerTitle}>Riwayat Perubahan Paket</Text>
          <Text style={styles.headerSubtitle}>
            Daftar semua perubahan paket langganan
          </Text>
        </View>
      </View>

      {changes.length === 0 ? (
        <EmptyState message="Belum ada riwayat perubahan paket" />
      ) : (
        changes.map((c) => (
          <Card key={c.id} style={styles.card}>
            <View style={styles.changeRow}>
              <View style={styles.changeInfo}>
                <Text style={[styles.changeFrom, { color: colors.foreground }]}>
                  {c.fromPlan}
                </Text>
                <Text style={styles.changeArrow}> → </Text>
                <Text style={[styles.changeTo, { color: colors.foreground, fontWeight: '700' }]}>
                  {c.toPlan}
                </Text>
              </View>
              <Badge variant={c.status === 'APPLIED' ? 'default' : 'secondary'}>
                {c.status === 'APPLIED' ? 'Diterapkan' : c.status === 'PENDING' ? 'Menunggu' : c.status}
              </Badge>
            </View>
            <View style={styles.changeDetail}>
              <Text style={styles.changeDetailLabel}>Timing</Text>
              <Text style={styles.changeDetailValue}>
                {c.timing === 'IMMEDIATE' ? 'Segera' : 'Periode Berikutnya'}
              </Text>
            </View>
            <View style={styles.changeDetail}>
              <Text style={styles.changeDetailLabel}>Prorasi</Text>
              <Text style={styles.changeDetailValue}>{c.proration}</Text>
            </View>
            <View style={styles.changeDetail}>
              <Text style={styles.changeDetailLabel}>Tanggal Berlaku</Text>
              <Text style={styles.changeDetailValue}>
                {c.effectiveDate ? new Date(c.effectiveDate).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                }) : '—'}
              </Text>
            </View>
            {c.amountMinor > 0 && (
              <View style={styles.changeDetail}>
                <Text style={styles.changeDetailLabel}>Biaya</Text>
                <Text style={[styles.changeDetailValue, { color: '#dc2626', fontWeight: '600' }]}>
                  {formatMoney(c.amountMinor, c.currency)}
                </Text>
              </View>
            )}
            <View style={styles.changeDetail}>
              <Text style={styles.changeDetailLabel}>Dibuat pada</Text>
              <Text style={styles.changeDetailValue}>
                {c.createdAt ? new Date(c.createdAt).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                }) : '—'}
              </Text>
            </View>
          </Card>
        ))
      )}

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
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748b',
  },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  changeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  changeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  changeFrom: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748b',
  },
  changeArrow: {
    fontSize: 15,
    color: '#94a3b8',
  },
  changeTo: {
    fontSize: 15,
  },
  changeDetail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  changeDetailLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  changeDetailValue: {
    fontSize: 13,
    color: '#0f172a',
  },
  bottomSpacer: {
    height: 20,
  },
});
