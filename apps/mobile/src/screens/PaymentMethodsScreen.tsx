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
import { Badge } from '../components/ui/Badge';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import {
  getPaymentMethods,
  setDefaultPaymentMethod,
  deletePaymentMethod,
  formatMoney,
} from '../services/billing';
import type { OfflinePaymentMethod } from '../types/offline';
import { PAYMENT_METHOD_TYPE_LABEL } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function PaymentMethodsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [methods, setMethods] = useState<OfflinePaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPaymentMethods('current');
      setMethods(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat metode pembayaran');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = () => {
    navigation.navigate('PaymentMethodForm', {});
  };

  const handleEdit = (method: OfflinePaymentMethod) => {
    navigation.navigate('PaymentMethodForm', { paymentMethodId: method.id });
  };

  const handleSetDefault = async (method: OfflinePaymentMethod) => {
    if (method.isDefault) return;
    try {
      await setDefaultPaymentMethod(method.id, 'current');
      await load();
      Alert.alert('Metode Default', 'Metode pembayaran ini telah diatur sebagai default.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menetapkan default');
    }
  };

  const handleDelete = async (method: OfflinePaymentMethod) => {
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Hapus Metode Pembayaran',
        'Apakah Anda yakin ingin menghapus metode pembayaran ini?',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Hapus', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (!confirmed) return;
    try {
      await deletePaymentMethod(method.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus metode pembayaran');
    }
  };

  if (loading) {
    return <LoadingState message="Memuat metode pembayaran..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (methods.length === 0) {
    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState
          message="Belum ada metode pembayaran. Tambah metode baru di bawah."
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            Metode Pembayaran
          </Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={handleAdd}
            activeOpacity={0.7}
          >
            <Text style={styles.addButtonText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {methods.map((m) => (
        <TouchableOpacity
          key={m.id}
          style={styles.listItem}
          onPress={() => handleEdit(m)}
          activeOpacity={0.8}
        >
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text style={[styles.label, { color: colors.foreground }]}>
                {m.provider}
              </Text>
              <Badge variant={m.isDefault ? 'default' : 'secondary'}>
                {m.isDefault ? 'Default' : 'Aktif'}
              </Badge>
            </View>
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              Tipe:
              {m.type === 'bank_transfer' ? 'Transfer Bank' : m.type === 'credit_card' ? 'Kartu Kredit' : m.type === 'e_wallet' ? 'Dompet Digital' : 'Virtual Account'}
            </Text>
            {m.accountNumber && (
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                Rekening: {m.accountNumber}
              </Text>
            )}
            <View style={styles.actionRow}>
              {!m.isDefault && (
                <TouchableOpacity
                  style={styles.setDefaultButton}
                  onPress={() => handleSetDefault(m)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.actionButtonText}>Set Default</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDelete(m)}
                activeOpacity={0.7}
              >
                <Text style={styles.actionButtonText}>Hapus</Text>
              </TouchableOpacity>
            </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
  },
  card: { marginBottom: 0 },
  listItem: { marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  label: { fontSize: 16, fontWeight: '600' },
  meta: { fontSize: 13, marginTop: 2 },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  setDefaultButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
  },
  deleteButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bottomSpacer: { height: 20 },
});
