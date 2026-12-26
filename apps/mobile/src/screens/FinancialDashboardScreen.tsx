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
  getFinancialSummary,
  getFinancialTransactions,
  seedDefaultCategories,
  formatMoney,
} from '../services/finance';
import { FinancialSummaryCard } from '../components/ui/FinancialSummaryCard';
import { TransactionCard } from '../components/ui/TransactionCard';
import type { FinancialTransactionListItem } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function FinancialDashboardScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [summary, setSummary] = useState<{
    totalIncomeCents: number;
    totalExpenseCents: number;
    netProfitCents: number;
    currency: string;
    transactionCount: number;
  } | null>(null);
  const [transactions, setTransactions] = useState<FinancialTransactionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await seedDefaultCategories('current');
      const [sum, txns] = await Promise.all([
        getFinancialSummary('current'),
        getFinancialTransactions('current'),
      ]);
      setSummary(sum);
      setTransactions(
        txns.map((t) => ({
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
        })),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data keuangan');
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

  if (loading) {
    return <LoadingState message="Memuat keuangan..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (!summary) {
    return <EmptyState message="Tidak ada data keuangan" />;
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Dashboard Keuangan
        </Text>
        <Button onPress={handleAddTransaction} size="sm">
          Tambah Transaksi
        </Button>
      </View>

      <Card style={styles.card}>
        <FinancialSummaryCard
          label="Total Pemasukan"
          amountCents={summary.totalIncomeCents}
          currency={summary.currency}
          variant="income"
        />
        <FinancialSummaryCard
          label="Total Pengeluaran"
          amountCents={summary.totalExpenseCents}
          currency={summary.currency}
          variant="expense"
        />
        <FinancialSummaryCard
          label="Laba Bersih"
          amountCents={summary.netProfitCents}
          currency={summary.currency}
          variant="net"
        />
      </Card>

      <View style={styles.sectionRow}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Transaksi Terbaru ({summary.transactionCount})
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('TransactionsList')}
          activeOpacity={0.7}
        >
          <Text style={[styles.seeAll, { color: colors.primary }]}>Lihat Semua</Text>
        </TouchableOpacity>
      </View>

      {transactions.length === 0 ? (
        <EmptyState message="Belum ada transaksi keuangan" />
      ) : (
        transactions.slice(0, 5).map((t) => (
          <TransactionCard
            key={t.id}
            item={t}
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
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  seeAll: {
    fontSize: 14,
    fontWeight: '600',
  },
  bottomSpacer: {
    height: 20,
  },
});
