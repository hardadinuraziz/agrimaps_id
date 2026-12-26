import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import {
  financialTransactionRepository,
} from '../services/repositories';
import {
  formatMoney,
} from '../services/finance';
import type { OfflineFinancialTransaction } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function FinanceOverviewScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [transactions, setTransactions] = useState<OfflineFinancialTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await financialTransactionRepository.getAll('current');
      setTransactions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat ringkasan keuangan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totalIncomeCents = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amountCents, 0);
  const totalExpenseCents = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amountCents, 0);
  const netProfitCents = totalIncomeCents - totalExpenseCents;

  const currency = transactions.length > 0 ? transactions[0].currency : 'IDR';

  if (loading) {
    return <LoadingState message="Memuat ringkasan keuangan..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (transactions.length === 0) {
    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState message="Belum ada transaksi keuangan" />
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
          Ringkasan Keuangan
        </Text>
      </View>

      <Card style={styles.statsCard}>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Total Pemasukan
            </Text>
            <Text style={[styles.statValue, { color: '#16a34a' }]}>
              {formatMoney(totalIncomeCents, currency)}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Total Pengeluaran
            </Text>
            <Text style={[styles.statValue, { color: '#ef4444' }]}>
              {formatMoney(totalExpenseCents, currency)}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Laba Bersih
            </Text>
            <Text style={[styles.statValue, { color: colors.foreground }]}>
              {formatMoney(netProfitCents, currency)}
            </Text>
          </View>
        </View>
      </Card>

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
  statsCard: { marginBottom: 16 },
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
  bottomSpacer: { height: 20 },
});
