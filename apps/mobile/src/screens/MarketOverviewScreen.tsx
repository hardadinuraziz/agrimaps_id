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
  seedDefaultCommodities,
  getMarketPriceListItems,
  getMarketCommodities,
  formatMoney,
} from '../services/marketPrices';
import { PriceCard } from '../components/ui/PriceCard';
import type { MarketPriceListItem } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function MarketOverviewScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [prices, setPrices] = useState<MarketPriceListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await seedDefaultCommodities('current');
      const priceItems = await getMarketPriceListItems('current');
      setPrices(priceItems);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat harga komoditas');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const upCount = prices.filter((p) => p.changeDirection === 'up').length;
  const downCount = prices.filter((p) => p.changeDirection === 'down').length;

  const handleViewAlerts = () => {
    navigation.navigate('PriceAlerts');
  };

  if (loading) {
    return <LoadingState message="Memuat harga komoditas..." />;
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
          Harga Komoditas
        </Text>
        <View style={styles.actionRow}>
          <Button
            variant="outline"
            onPress={handleViewAlerts}
            size="sm"
            style={styles.actionButton}
          >
            Peringatan
          </Button>
        </View>
      </View>

      <Card style={styles.statsCard}>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Naik
            </Text>
            <Text style={[styles.statValue, { color: '#16a34a' }]}>
              {upCount}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Turun
            </Text>
            <Text style={[styles.statValue, { color: '#ef4444' }]}>
              {downCount}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Total
            </Text>
            <Text style={[styles.statValue, { color: colors.foreground }]}>
              {prices.length}
            </Text>
          </View>
        </View>
      </Card>

      {prices.length === 0 ? (
        <EmptyState message="Belum ada data harga komoditas" />
      ) : (
        prices.map((p) => (
          <PriceCard
            key={p.id}
            item={p}
            onPress={() => navigation.navigate('PriceDetail', { commodityId: p.id })}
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
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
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
