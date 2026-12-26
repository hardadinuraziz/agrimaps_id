import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import {
  listAddOns,
  cancelAddOn,
  purchaseAddOn,
  formatMoney,
} from '../services/billing';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params: { subscriptionId: string };
  };
};

export default function AddOnsScreen({
  navigation,
  route,
}: Props) {
  const { subscriptionId } = route.params;
  const { colors } = useTheme();
  const [addOns, setAddOns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newAddOnKey, setNewAddOnKey] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [purchasing, setPurchasing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listAddOns(subscriptionId);
      setAddOns(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat add-on');
    } finally {
      setLoading(false);
    }
  }, [subscriptionId]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePurchase = async () => {
    if (!newAddOnKey.trim()) {
      Alert.alert('Kode Add-on', 'Silakan masukkan kode add-on.');
      return;
    }
    setPurchasing(true);
    try {
      await purchaseAddOn({
        subscriptionId,
        addOnKey: newAddOnKey.trim(),
        quantity: quantity ? Number.parseInt(quantity, 10) : 1,
      });
      setNewAddOnKey('');
      setQuantity('1');
      Alert.alert('Add-on Dibeli', 'Add-on telah ditambahkan ke langganan Anda.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membeli add-on');
    } finally {
      setPurchasing(false);
    }
  };

  const handleCancel = async (addOnId: string) => {
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Batalkan Add-on',
        'Apakah Anda yakin ingin membatalkan add-on ini?',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Batalkan', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (!confirmed) return;
    try {
      await cancelAddOn(addOnId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membatalkan add-on');
    }
  };

  if (loading) {
    return <LoadingState message="Memuat add-on..." />;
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
          <Text style={styles.headerTitle}>Add-on Langganan</Text>
          <Text style={styles.headerSubtitle}>
            Kelola add-on tambahan untuk langganan Anda
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Beli Add-on Baru</Text>
        <Input
          value={newAddOnKey}
          onChangeText={setNewAddOnKey}
          placeholder="Contoh: storage_extra, support_priority"
          label="Kode Add-on"
        />
        <Input
          value={quantity}
          onChangeText={setQuantity}
          placeholder="1"
          label="Jumlah"
          keyboardType="numeric"
        />
        <Button
          onPress={handlePurchase}
          disabled={purchasing || !newAddOnKey.trim()}
          loading={purchasing}
        >
          Beli Add-on
        </Button>
      </View>

      <View style={styles.listSection}>
        <Text style={styles.sectionTitle}>Add-on Aktif</Text>
        {addOns.length === 0 ? (
          <EmptyState message="Belum ada add-on aktif" />
        ) : (
          addOns.map((a) => (
            <TouchableOpacity
              key={a.id}
              style={styles.addOnItem}
              activeOpacity={0.8}
            >
              <View style={styles.addOnItemLeft}>
                <Text style={[styles.addOnItemName, { color: colors.foreground }]}>
                  {a.addOnName ?? a.addOnKey ?? 'Add-on'}
                </Text>
                <Badge variant="secondary">{a.status}</Badge>
              </View>
              <View style={styles.addOnItemRight}>
                <Text style={[styles.addOnItemPrice, { color: colors.foreground }]}>
                  {formatMoney(a.amountMinor, a.currency)}
                </Text>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => handleCancel(a.id)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelButtonText}>Batalkan</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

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
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 12,
  },
  listSection: {
    marginBottom: 16,
  },
  addOnItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  addOnItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addOnItemName: {
    fontSize: 14,
    fontWeight: '600',
  },
  addOnItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  addOnItemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  cancelButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#fef2f2',
  },
  cancelButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#dc2626',
  },
  bottomSpacer: {
    height: 20,
  },
});
