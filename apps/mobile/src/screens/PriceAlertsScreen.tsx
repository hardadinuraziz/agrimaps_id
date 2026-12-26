import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import {
  getPriceAlerts,
  togglePriceAlert,
  deletePriceAlert,
  formatMoney,
} from '../services/marketPrices';
import { PriceAlertToggle } from '../components/ui/PriceAlertToggle';
import type { PriceAlert } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function PriceAlertsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPriceAlerts('current');
      setAlerts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat peringatan harga');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddAlert = () => {
    navigation.navigate('PriceDetail', { commodityId: '' });
  };

  const handleToggle = async (id: string, isActive: boolean) => {
    try {
      await togglePriceAlert(id, isActive);
      await load();
    } catch (err) {
      Alert.alert(
        'Gagal Mengubah',
        err instanceof Error ? err.message : 'Gagal mengubah status peringatan',
      );
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Hapus Peringatan',
        'Yakin ingin menghapus peringatan harga ini?',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Hapus', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (confirmed) {
      try {
        await deletePriceAlert(id);
        await load();
      } catch (err) {
        Alert.alert(
          'Gagal Hapus',
          err instanceof Error ? err.message : 'Gagal menghapus peringatan',
        );
      }
    }
  };

  const activeCount = alerts.filter((a) => a.isActive).length;
  const triggeredCount = alerts.filter((a) => !!a.triggeredAt).length;

  if (loading) {
    return <LoadingState message="Memuat peringatan..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Peringatan Harga
        </Text>
        <Button onPress={handleAddAlert} size="sm">
          Tambah
        </Button>
      </View>

      <Card style={styles.statsCard}>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Aktif
            </Text>
            <Text style={[styles.statValue, { color: colors.primary }]}>
              {activeCount}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Terpicu
            </Text>
            <Text style={[styles.statValue, { color: '#ef4444' }]}>
              {triggeredCount}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Total
            </Text>
            <Text style={[styles.statValue, { color: colors.foreground }]}>
              {alerts.length}
            </Text>
          </View>
        </View>
      </Card>

      {alerts.length === 0 ? (
        <EmptyState message="Belum ada peringatan harga" />
      ) : (
        alerts.map((alert) => (
          <PriceAlertToggle
            key={alert.id}
            alert={alert}
            onToggle={handleToggle}
            onPress={() => navigation.navigate('PriceDetail', { commodityId: alert.commodityId })}
          />
        ))
      )}

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  statsCard: {
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statItem: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
});
