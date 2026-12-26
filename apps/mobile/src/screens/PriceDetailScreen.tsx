import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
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
import { LoadingState, ErrorState } from '../components/ui/StateViews';
import {
  getMarketCommodities,
  getLatestPrice,
  getPriceHistory,
  createPriceAlert,
  getActivePriceAlerts,
  togglePriceAlert,
  formatMoney,
} from '../services/marketPrices';
import { PriceChangeBadge } from '../components/ui/PriceChangeBadge';
import type { MarketCommodity } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params: { commodityId: string };
  };
};

export default function PriceDetailScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const [commodity, setCommodity] = useState<MarketCommodity | null>(null);
  const [latestPrice, setLatestPrice] = useState<{
    priceCents: number;
    currency: string;
    priceDate: string;
    changeCents: number | null;
    changePercent: number | null;
  } | null>(null);
  const [history, setHistory] = useState<Array<{ priceCents: number; priceDate: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alertThreshold, setAlertThreshold] = useState<string>('');
  const [thresholdType, setThresholdType] = useState<'above' | 'below'>('above');
  const [creatingAlert, setCreatingAlert] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [commodities, price] = await Promise.all([
        getMarketCommodities('current'),
        getLatestPrice(route.params.commodityId, 'current'),
      ]);
      const comm = commodities.find((c) => c.id === route.params.commodityId);
      setCommodity(comm ?? null);
      if (price) {
        setLatestPrice({
          priceCents: price.priceCents,
          currency: price.currency,
          priceDate: price.priceDate,
          changeCents: price.changeCents,
          changePercent: price.changePercent,
        });
        const hist = await getPriceHistory(route.params.commodityId, 'current', 7);
        setHistory(hist.map((h) => ({ priceCents: h.priceCents, priceDate: h.priceDate })));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail harga');
    } finally {
      setLoading(false);
    }
  }, [route.params.commodityId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateAlert = async () => {
    if (!commodity) return;
    const threshold = Number(alertThreshold);
    if (!threshold || threshold <= 0) {
      Alert.alert('Masukkan ambang batas yang valid');
      return;
    }
    setCreatingAlert(true);
    try {
      await createPriceAlert(
        {
          commodityId: commodity.id,
          thresholdType,
          thresholdCents: threshold,
          currency: latestPrice?.currency ?? 'IDR',
        },
        'current',
        'current',
      );
      setAlertThreshold('');
      setCreatingAlert(false);
    } catch (err) {
      setCreatingAlert(false);
      Alert.alert(
        'Gagal Buat Peringatan',
        err instanceof Error ? err.message : 'Gagal membuat peringatan harga',
      );
    }
  };

  const handleToggleAlert = async (alertId: string, isActive: boolean) => {
    try {
      await togglePriceAlert(alertId, isActive);
    } catch (err) {
      Alert.alert(
        'Gagal Mengubah',
        err instanceof Error ? err.message : 'Gagal mengubah status peringatan',
      );
    }
  };

  if (loading) {
    return <LoadingState message="Memuat detail harga..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (!commodity || !latestPrice) {
    return <ErrorState message="Data komoditas tidak ditemukan" onRetry={load} />;
  }

  const isUp = latestPrice.changePercent != null && latestPrice.changePercent > 0;
  const changeColor = isUp ? '#16a34a' : latestPrice.changePercent != null && latestPrice.changePercent < 0 ? '#ef4444' : '#6b7280';
  const changeSign = latestPrice.changePercent != null && latestPrice.changePercent > 0 ? '+' : '';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Card style={styles.headerCard}>
        <View style={styles.commodityHeader}>
          <Text style={[styles.commodityName, { color: colors.foreground }]}>
            {commodity.name}
          </Text>
          <Text style={[styles.commodityCode, { color: colors.mutedForeground }]}>
            {commodity.commodityCode} • {commodity.unit}
          </Text>
        </View>
        <Text style={[styles.currentPrice, { color: colors.foreground }]}>
          {formatMoney(latestPrice.priceCents, latestPrice.currency)}
        </Text>
        <View style={styles.changeContainer}>
          <PriceChangeBadge changePercent={latestPrice.changePercent} />
          <Text style={[styles.changeLabel, { color: colors.mutedForeground }]}>
            {new Date(latestPrice.priceDate).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </View>
      </Card>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Riwayat Harga (7 hari)
        </Text>
        {history.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Belum ada riwayat harga
          </Text>
        ) : (
          history.map((h, idx) => (
            <View key={idx} style={styles.historyRow}>
              <Text style={[styles.historyDate, { color: colors.mutedForeground }]}>
                {new Date(h.priceDate).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                })}
              </Text>
              <Text style={[styles.historyPrice, { color: colors.foreground }]}>
                {formatMoney(h.priceCents, latestPrice.currency)}
              </Text>
            </View>
          ))
        )}
      </View>

      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Buat Peringatan Harga
        </Text>
        <View style={styles.inputRow}>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            onChangeText={setAlertThreshold}
            value={alertThreshold}
            keyboardType="numeric"
          />
          <Text style={[styles.unitText, { color: colors.mutedForeground }]}>
            {latestPrice.currency}
          </Text>
        </View>
        <View style={styles.typeRow}>
          <TouchableOpacity
            style={[styles.typeButton, thresholdType === 'above' && styles.typeButtonActive]}
            onPress={() => setThresholdType('above')}
            activeOpacity={0.7}
          >
            <Text style={[styles.typeButtonText, { color: thresholdType === 'above' ? '#fff' : colors.foreground }]}>
              Di atas
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeButton, thresholdType === 'below' && styles.typeButtonActive]}
            onPress={() => setThresholdType('below')}
            activeOpacity={0.7}
          >
            <Text style={[styles.typeButtonText, { color: thresholdType === 'below' ? '#fff' : colors.foreground }]}>
              Di bawah
            </Text>
          </TouchableOpacity>
        </View>
        <Button
          onPress={handleCreateAlert}
          disabled={creatingAlert || !alertThreshold}
          loading={creatingAlert}
          style={styles.createButton}
        >
          Buat Peringatan
        </Button>
      </Card>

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
  headerCard: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  commodityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  commodityName: {
    fontSize: 22,
    fontWeight: '700',
  },
  commodityCode: {
    fontSize: 14,
  },
  currentPrice: {
    fontSize: 36,
    fontWeight: '800',
    marginBottom: 12,
  },
  changeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  changeLabel: {
    fontSize: 14,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
    color: '#0f172a',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 20,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  historyDate: {
    fontSize: 14,
    fontWeight: '500',
  },
  historyPrice: {
    fontSize: 14,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 2,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#0f172a',
  },
  unitText: {
    fontSize: 14,
    color: '#64748b',
    marginLeft: 6,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  typeButtonActive: {
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  createButton: {
    marginTop: 8,
  },
  bottomSpacer: {
    height: 20,
  },
});
