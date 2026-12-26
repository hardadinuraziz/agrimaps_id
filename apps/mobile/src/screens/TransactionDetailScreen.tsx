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
import { LoadingState, ErrorState } from '../components/ui/StateViews';
import {
  getFinancialTransactions,
  deleteFinancialTransaction,
  formatMoney,
} from '../services/finance';
import type { OfflineFinancialTransaction } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params: { transactionId: string };
  };
};

export default function TransactionDetailScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const [transaction, setTransaction] = useState<OfflineFinancialTransaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getFinancialTransactions('current');
      const found = data.find((t) => t.id === route.params.transactionId);
      setTransaction(found ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat transaksi');
    } finally {
      setLoading(false);
    }
  }, [route.params.transactionId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async () => {
    if (!transaction) return;
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Hapus Transaksi',
        'Yakin ingin menghapus transaksi ini?',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Hapus', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (confirmed) {
      try {
        await deleteFinancialTransaction(transaction.id);
        navigation.goBack();
      } catch (err) {
        Alert.alert(
          'Gagal Hapus',
          err instanceof Error ? err.message : 'Gagal menghapus transaksi',
        );
      }
    }
  };

  if (loading) {
    return <LoadingState message="Memuat transaksi..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (!transaction) {
    return <ErrorState message="Transaksi tidak ditemukan" onRetry={load} />;
  }

  const isIncome = transaction.type === 'income';
  const color = isIncome ? '#16a34a' : '#ef4444';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Card style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={[styles.typeBadge, { color }]}>
            {isIncome ? 'Pemasukan' : 'Pengeluaran'}
          </Text>
          <Text style={[styles.amount, { color: colors.foreground }]}>
            {formatMoney(transaction.amountCents, transaction.currency)}
          </Text>
        </View>
        {transaction.description && (
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
              Deskripsi
            </Text>
            <Text style={[styles.metaValue, { color: colors.foreground }]}>
              {transaction.description}
            </Text>
          </View>
        )}
        {transaction.notes && (
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
              Catatan
            </Text>
            <Text style={[styles.metaValue, { color: colors.foreground }]}>
              {transaction.notes}
            </Text>
          </View>
        )}
        <View style={styles.metaRow}>
          <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
            Tanggal
          </Text>
          <Text style={[styles.metaValue, { color: colors.foreground }]}>
            {new Date(transaction.transactionDate).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
            Status Sinkron
          </Text>
          <Text style={[styles.metaValue, { color: colors.mutedForeground }]}>
            {transaction.syncStatus === 'synced' ? 'Disinkronkan' : 'Tertunda'}
          </Text>
        </View>
      </Card>

      <View style={styles.buttonRow}>
        <Button
          variant="outline"
          onPress={() => navigation.goBack()}
          style={styles.button}
        >
          Kembali
        </Button>
        <Button
          variant="destructive"
          onPress={handleDelete}
          style={styles.button}
        >
          Hapus
        </Button>
      </View>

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
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  typeBadge: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  amount: {
    fontSize: 32,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  metaLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  metaValue: {
    fontSize: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
  },
  bottomSpacer: {
    height: 20,
  },
});
