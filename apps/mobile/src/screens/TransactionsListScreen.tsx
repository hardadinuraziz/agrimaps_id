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
  getFinancialTransactions,
  deleteFinancialTransaction,
  formatMoney,
} from '../services/finance';
import { TransactionCard } from '../components/ui/TransactionCard';
import type { OfflineFinancialTransaction } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function TransactionsListScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [transactions, setTransactions] = useState<OfflineFinancialTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getFinancialTransactions('current');
      setTransactions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat transaksi');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddTransaction = () => {
    navigation.navigate('TransactionForm');
  };

  const handleDelete = async (id: string) => {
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
        await deleteFinancialTransaction(id);
        await load();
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

  const incomeTotal = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amountCents, 0);
  const expenseTotal = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amountCents, 0);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Transaksi Keuangan
        </Text>
        <Button onPress={handleAddTransaction} size="sm">
          Tambah
        </Button>
      </View>

      <Card style={styles.card}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>
              Pemasukan
            </Text>
            <Text style={[styles.summaryValue, { color: colors.primary }]}>
              {formatMoney(incomeTotal, 'IDR')}
            </Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>
              Pengeluaran
            </Text>
            <Text style={[styles.summaryValue, { color: colors.destructive }]}>
              {formatMoney(expenseTotal, 'IDR')}
            </Text>
          </View>
        </View>
      </Card>

      {transactions.length === 0 ? (
        <EmptyState message="Belum ada transaksi keuangan" />
      ) : (
        transactions.map((t) => (
          <TransactionCard
            key={t.id}
            item={{
              id: t.id,
              categoryName: null,
              categoryColor: null,
              type: t.type,
              amountCents: t.amountCents,
              currency: t.currency,
              description: t.description,
              transactionDate: t.transactionDate,
              typeLabel: t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
              syncStatus: t.syncStatus,
            }}
            onPress={() => navigation.navigate('TransactionDetail', { transactionId: t.id })}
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
  card: {
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  summaryItem: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
});
