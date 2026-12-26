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
  getInvoices,
  formatMoney,
} from '../services/billing';
import type { OfflineInvoice } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function InvoiceListScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [invoices, setInvoices] = useState<OfflineInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getInvoices('current');
      setInvoices(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat faktur');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <LoadingState message="Memuat faktur..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (invoices.length === 0) {
    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState message="Belum ada faktur" />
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
          Faktur
        </Text>
      </View>

      {invoices.map((inv) => (
        <TouchableOpacity
          key={inv.id}
          style={styles.listItem}
          onPress={() => navigation.navigate('InvoiceDetail', { invoiceId: inv.id })}
          activeOpacity={0.8}
        >
          <Card key={inv.id} style={styles.card}>
            <View style={styles.row}>
              <Text style={[styles.label, { color: colors.foreground }]}>
                {inv.invoiceNumber}
              </Text>
              <Badge
                variant={
                  inv.status === 'paid' ? 'default' : inv.status === 'void' ? 'destructive' : 'secondary'
                }
              >
                {inv.status === 'paid' ? 'Lunas' : inv.status === 'open' ? 'Terjual' : inv.status === 'draft' ? 'Draft' : inv.status === 'void' ? 'Batal' : 'Tidak Dapat Ditagih'}
              </Badge>
            </View>
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              {formatMoney(inv.totalCents, inv.currency)}
            </Text>
            {inv.dueDate && (
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                Jatuh tempo: {new Date(inv.dueDate).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </Text>
            )}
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
  headerTitle: { fontSize: 20, fontWeight: '700' },
  card: { marginBottom: 0 },
  listItem: { marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  label: { fontSize: 16, fontWeight: '600' },
  meta: { fontSize: 13, marginTop: 2 },
  bottomSpacer: { height: 20 },
});
