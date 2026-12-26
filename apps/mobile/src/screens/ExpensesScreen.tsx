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
import { Badge } from '../components/ui/Badge';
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

export default function ExpensesScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [transactions, setTransactions] = useState<OfflineFinancialTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await financialTransactionRepository.getAll('current');
      const expenses = data.filter((t) => t.type === 'expense');
      setTransactions(expenses);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat pengeluaran');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <LoadingState message="Memuat pengeluaran..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (transactions.length === 0) {
    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState message="Belum ada pengeluaran" />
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
          Pengeluaran
        </Text>
      </View>

      {transactions.map((e) => (
        <Card key={e.id} style={styles.card}>
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              {formatMoney(e.amountCents, e.currency)}
            </Text>
            <Badge variant="secondary">{e.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}</Badge>
          </View>
          {e.description && (
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>{e.description}</Text>
          )}
          <Text style={[styles.meta, { color: colors.mutedForeground }]}>
            {new Date(e.transactionDate).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </Card>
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
  card: { marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  label: { fontSize: 16, fontWeight: '600' },
  meta: { fontSize: 13, marginTop: 2 },
  bottomSpacer: { height: 20 },
});
