import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import {
  getSubscriptions,
  formatMoney,
} from '../services/billing';
import type { OfflineSubscription } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function SubscriptionListScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [subscriptions, setSubscriptions] = useState<OfflineSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSubscriptions('current');
      setSubscriptions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat langganan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <LoadingState message="Memuat langganan..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (subscriptions.length === 0) {
    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState message="Belum ada langganan" />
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
          Langganan
        </Text>
      </View>

      {subscriptions.map((sub) => (
        <TouchableOpacity
          key={sub.id}
          style={styles.listItem}
          onPress={() => navigation.navigate('SubscriptionDetail', { subscriptionId: sub.id })}
          activeOpacity={0.8}
        >
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text style={[styles.label, { color: colors.foreground }]}>
                {sub.planName ?? sub.planId}
              </Text>
              <Badge
                variant={
                  sub.status === 'active' ? 'default' : sub.status === 'canceled' ? 'destructive' : 'secondary'
                }
              >
                {sub.status === 'active' ? 'Aktif' : sub.status === 'canceled' ? 'Dibatalkan' : sub.status === 'past_due' ? 'Jatuh Tempo' : sub.status === 'trialing' ? 'Coba Gratis' : 'Belum Lengkap'}
              </Badge>
            </View>
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              Periode: {new Date(sub.currentPeriodStart).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })} - {new Date(sub.currentPeriodEnd).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>
          </Card>
        </TouchableOpacity>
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
    marginBottom: 16,
  },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  card: { marginBottom: 0 },
  listItem: { marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  label: { fontSize: 16, fontWeight: '600' },
  meta: { fontSize: 13, marginTop: 2 },
  bottomSpacer: { height: 20 },
});
