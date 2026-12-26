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
import { apiClient } from '../services/api';
import {
  getInvoiceById,
  markInvoiceAsPaid,
  formatMoney,
} from '../services/billing';
import type { OfflineInvoice, OfflineInvoiceLineItem } from '../types/offline';
import { INVOICE_STATUS_LABELS } from '../types/offline';

type InvoiceLineItemView = {
  id: string;
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
};

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params: { invoiceId: string };
  };
};

export default function InvoiceDetailScreen({
  navigation,
  route,
}: Props) {
  const { invoiceId } = route.params;
  const { colors } = useTheme();
  const [invoice, setInvoice] = useState<OfflineInvoice | null>(null);
  const [lineItems, setLineItems] = useState<InvoiceLineItemView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const inv = await getInvoiceById(invoiceId);
      if (inv) {
        setInvoice(inv);
        // Try to fetch line items from API
        try {
          const items = await apiClient.get<{ id: string; description: string; quantity: number; unit_price_cents: number; total_cents: number }[]>(
            `/invoices/${invoiceId}/line-items`,
          );
          setLineItems(items.map((it) => ({
            id: it.id,
            description: it.description,
            quantity: it.quantity,
            unitPriceCents: it.unit_price_cents,
            totalCents: it.total_cents,
          })));
        } catch {
          // Line items endpoint may not exist; fall back to empty
          setLineItems([]);
        }
      } else {
        setError('Faktur tidak ditemukan');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail faktur');
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePay = async () => {
    if (!invoice) return;
    if (invoice.status === 'paid') {
      Alert.alert('Sudah Lunas', 'Faktur ini telah dibayar.');
      return;
    }
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Bayar Faktur',
        `Apakah Anda yakin ingin membayar faktur ${invoice.invoiceNumber} sebesar ${formatMoney(invoice.totalCents, invoice.currency)}?`,
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Bayar', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (!confirmed) return;
    setPaying(true);
    try {
      await markInvoiceAsPaid(invoiceId);
      Alert.alert('Faktur Lunas', 'Faktur telah ditandai sebagai lunas.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membayar faktur');
    } finally {
      setPaying(false);
    }
  };

  const handleMarkVoid = async () => {
    if (!invoice) return;
    if (invoice.status === 'void') {
      Alert.alert('Dibatalkan', 'Faktur ini telah dibatalkan.');
      return;
    }
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Batalkan Faktur',
        'Apakah Anda yakin ingin membatalkan faktur ini?',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Batalkan', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (!confirmed) return;
    try {
      await apiClient.post(`/invoices/${invoiceId}/status`, { status: 'VOID' });
      Alert.alert('Faktur Dibatalkan', 'Faktur telah dibatalkan.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membatalkan faktur');
    }
  };

  if (loading) {
    return <LoadingState message="Memuat detail faktur..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (!invoice) {
    return <EmptyState message="Faktur tidak tersedia" />;
  }

  const statusLabel = INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status;
  const canPay = invoice.status === 'open' || invoice.status === 'draft';
  const canVoid = invoice.status === 'open' || invoice.status === 'draft';

  const subtotal = invoice.subtotalCents;
  const tax = invoice.taxCents;
  const total = invoice.totalCents;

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
          <Text style={styles.headerTitle}>
            {invoice.invoiceNumber}
          </Text>
          <Badge
            variant={
              invoice.status === 'paid' ? 'default' : invoice.status === 'void' ? 'destructive' : 'secondary'
            }
          >
            {statusLabel}
          </Badge>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Ringkasan Faktur</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Nomor Faktur</Text>
          <Text style={styles.detailValue}>{invoice.invoiceNumber}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Status</Text>
          <Text style={styles.detailValue}>{statusLabel}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Subtotal</Text>
          <Text style={styles.detailValue}>{formatMoney(subtotal, invoice.currency)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Pajak</Text>
          <Text style={styles.detailValue}>{formatMoney(tax, invoice.currency)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Total</Text>
          <Text style={[styles.detailValue, { fontWeight: '700' }]}>
            {formatMoney(total, invoice.currency)}
          </Text>
        </View>
        {invoice.dueDate && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Jatuh Tempo</Text>
            <Text style={styles.detailValue}>
              {new Date(invoice.dueDate).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>
          </View>
        )}
        {invoice.paidAt && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Dibayar pada</Text>
            <Text style={styles.detailValue}>{invoice.paidAt}</Text>
          </View>
        )}
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Langganan</Text>
          <Text style={styles.detailValue}>{invoice.subscriptionId ?? '—'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Status Sinkronisasi</Text>
          <Text style={[
            styles.detailValue,
            invoice.syncStatus === 'synced'
              ? { color: '#059669' }
              : { color: '#64748b' },
          ]}>
            {invoice.syncStatus}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Dibuat pada</Text>
          <Text style={styles.detailValue}>{invoice.createdAt ?? '—'}</Text>
        </View>
      </View>

      {lineItems.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Item Faktur</Text>
          {lineItems.map((item) => (
            <View key={item.id} style={styles.lineItemRow}>
              <Text style={styles.lineItemDesc}>{item.description}</Text>
              <View style={styles.lineItemAmounts}>
                <Text style={styles.lineItemQty}>{item.quantity}x</Text>
                <Text style={styles.lineItemPrice}>
                  {formatMoney(item.unitPriceCents, invoice.currency)}
                </Text>
                <Text style={[styles.lineItemTotal, { fontWeight: '600' }]}>
                  {formatMoney(item.totalCents, invoice.currency)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      <View style={styles.actions}>
        {canPay && (
          <TouchableOpacity
            style={[styles.actionButton, styles.payButton]}
            onPress={handlePay}
            activeOpacity={0.7}
            disabled={paying}
          >
            <Text style={styles.actionButtonText}>
              {paying ? 'Memproses...' : 'Bayar Sekarang'}
            </Text>
          </TouchableOpacity>
        )}
        {canVoid && (
          <TouchableOpacity
            style={[styles.actionButton, styles.voidButton]}
            onPress={handleMarkVoid}
            activeOpacity={0.7}
          >
            <Text style={styles.actionButtonText}>Batalkan Faktur</Text>
          </TouchableOpacity>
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
    marginBottom: 8,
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
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  detailLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  detailValue: {
    fontSize: 14,
    color: '#0f172a',
    fontWeight: '600',
  },
  lineItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  lineItemAmounts: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  lineItemDesc: {
    fontSize: 14,
    color: '#0f172a',
    flex: 1,
  },
  lineItemQty: {
    fontSize: 14,
    color: '#64748b',
  },
  lineItemPrice: {
    fontSize: 14,
    color: '#64748b',
  },
  lineItemTotal: {
    fontSize: 14,
    color: '#0f172a',
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  actionButton: {
    flex: 1,
    minWidth: 140,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payButton: {
    backgroundColor: '#059669',
  },
  voidButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  bottomSpacer: {
    height: 20,
  },
});
