import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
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

export default function AnalyticsDashboardScreen({ navigation }: Props) {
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
      setError(err instanceof Error ? err.message : 'Gagal memuat analitik');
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
  const transactionCount = transactions.length;
  const currency = transactions.length > 0 ? transactions[0].currency : 'IDR';

  if (loading) {
    return <LoadingState message="Memuat analitik..." />;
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
          Analitik & Laporan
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
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Transaksi
            </Text>
            <Text style={[styles.statValue, { color: colors.foreground }]}>
              {transactionCount}
            </Text>
          </View>
        </View>
      </Card>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Ringkasan Cepat
        </Text>
        <View style={styles.quickRow}>
          <TouchableOpacity style={[styles.quickCard, { backgroundColor: '#dbeafe' }]}>
            <Text style={[styles.quickLabel, { color: '#1e40af' }]}>
              Lihat Laporan Keuangan
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.quickCard, { backgroundColor: '#dcfce7' }]}>
            <Text style={[styles.quickLabel, { color: '#15803d' }]}>
              Ekspor Data CSV
            </Text>
          </TouchableOpacity>
        </View>
      </View>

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
    marginBottom: 20,
  },
  headerTitle: { fontSize: 22, fontWeight: '700' },
  statsCard: { marginBottom: 20 },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statItem: {
    flex: 1,
    minWidth: '48%',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 6,
    textAlign: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 12,
  },
  quickCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  quickLabel: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  bottomSpacer: { height: 20 },
});
