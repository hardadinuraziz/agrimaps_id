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
import {
  loadBillingDashboard,
  getInvoices,
  formatMoney,
} from '../services/billing';
import type { OfflineSubscription, OfflineInvoice } from '../types/offline';
import { SUBSCRIPTION_STATUS_LABELS, INVOICE_STATUS_LABELS } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function BillingDashboardScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [upcomingInvoices, setUpcomingInvoices] = useState<OfflineInvoice[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loadBillingDashboard('current');
      setDashboard(data);
      setUpcomingInvoices(data.upcomingInvoices);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat ringkasan pembayaran');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sub = dashboard?.subscription;
  const ents = dashboard?.entitlements ?? {};
  const accessMode = dashboard?.accessMode ?? null;

  const handleViewSubscription = () => {
    if (sub) {
      navigation.navigate('SubscriptionDetail', { subscriptionId: sub.id });
    } else {
      navigation.navigate('Subscribe');
    }
  };

  const handleViewInvoices = () => {
    navigation.navigate('InvoiceList');
  };

  const handleCheckQuota = async () => {
    Alert.alert('Kuota', 'Fitur pemeriksaan kuota akan segera tersedia.');
  };

  if (loading) {
    return <LoadingState message="Memuat ringkasan pembayaran..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  const statusLabel = sub
    ? SUBSCRIPTION_STATUS_LABELS[sub.status as keyof typeof SUBSCRIPTION_STATUS_LABELS] ?? sub.status
    : 'Tidak Ada Langganan';

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Ringkasan Pembayaran
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Kelola langganan, faktur, dan akses fitur
        </Text>
      </View>

      <View style={styles.subscriptionCard}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Langganan Aktif
        </Text>
        <View style={styles.subHeader}>
          <View style={styles.subInfo}>
            <Text style={[styles.subName, { color: colors.foreground }]}>
              {sub ? (sub.planName ?? sub.planId ?? '—') : '—'}
            </Text>
            <Badge
              variant={
                sub?.status === 'active' ? 'default' : sub?.status === 'canceled' ? 'destructive' : 'secondary'
              }
            >
              {statusLabel}
            </Badge>
          </View>
          <TouchableOpacity
            style={styles.manageButton}
            onPress={handleViewSubscription}
            activeOpacity={0.7}
          >
            <Text style={styles.manageButtonText}>
              {sub ? 'Kelola' : 'Langgan Sekarang'}
            </Text>
          </TouchableOpacity>
        </View>
        {sub && (
          <View style={styles.subDetailRow}>
            <Text style={styles.subDetailLabel}>Periode</Text>
            <Text style={styles.subDetailValue}>
              {new Date(sub.currentPeriodStart).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })} - {new Date(sub.currentPeriodEnd).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>
          </View>
        )}
        <View style={styles.accessRow}>
          <Text style={styles.accessLabel}>Akses Data</Text>
          <Text style={styles.accessValue}>
            {accessMode === 'FULL' ? 'Penuh' : accessMode === 'READ_ONLY' ? 'Hanya Baca' : '—'}
          </Text>
        </View>
      </View>

      <View style={styles.gridRow}>
        <Card style={styles.statCard}>
          <Text style={styles.statLabel}>Entitlement Fitur</Text>
          <Text style={styles.statValue}>
            {Object.keys(ents).length > 0 ? Object.keys(ents).length : '0'}
          </Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={styles.statLabel}>Faktur Mendatang</Text>
          <Text style={styles.statValue}>
            {upcomingInvoices.length}
          </Text>
        </Card>
      </View>

      <View style={styles.invoicesSection}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Faktur Terbaru
          </Text>
          <TouchableOpacity
            style={styles.viewAllButton}
            onPress={handleViewInvoices}
            activeOpacity={0.7}
          >
            <Text style={styles.viewAllText}>Lihat Semua</Text>
          </TouchableOpacity>
        </View>
        {upcomingInvoices.length === 0 ? (
          <EmptyState message="Belum ada faktur" />
        ) : (
          upcomingInvoices.slice(0, 3).map((inv) => (
            <TouchableOpacity
              key={inv.id}
              style={styles.invoiceItem}
              onPress={() => navigation.navigate('InvoiceDetail', { invoiceId: inv.id })}
              activeOpacity={0.8}
            >
              <View style={styles.invoiceItemLeft}>
                <Text style={[styles.invoiceItemNumber, { color: colors.foreground }]}>
                  {inv.invoiceNumber}
                </Text>
                <Badge
                  variant={
                    inv.status === 'paid' ? 'default' : inv.status === 'void' ? 'destructive' : 'secondary'
                  }
                >
                  {INVOICE_STATUS_LABELS[inv.status as keyof typeof INVOICE_STATUS_LABELS] ?? inv.status}
                </Badge>
              </View>
              <Text style={[styles.invoiceItemTotal, { color: colors.foreground }]}>
                {formatMoney(inv.totalCents, inv.currency)}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </View>

      <View style={styles.actions}>
        <Button
          onPress={handleViewSubscription}
          disabled={loading}
        >
          Kelola Langganan
        </Button>
        <Button
          onPress={handleViewInvoices}
          variant="outline"
          disabled={loading}
        >
          Kelola Faktur
        </Button>
      </View>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginBottom: 20,
  },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  subtitle: { fontSize: 14, marginTop: 4, color: '#64748b' },
  subscriptionCard: {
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
  },
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  subInfo: {
    flex: 1,
  },
  subName: {
    fontSize: 18,
    fontWeight: '700',
  },
  manageButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#eff6ff',
  },
  manageButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3b82f6',
  },
  subDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 8,
  },
  subDetailLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  subDetailValue: {
    fontSize: 13,
    color: '#0f172a',
  },
  accessRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  accessLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  accessValue: {
    fontSize: 13,
    color: '#0f172a',
    fontWeight: '600',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
  },
  statLabel: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  invoicesSection: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  viewAllButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  viewAllText: {
    fontSize: 13,
    color: '#3b82f6',
    fontWeight: '600',
  },
  invoiceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  invoiceItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  invoiceItemNumber: {
    fontSize: 14,
    fontWeight: '600',
  },
  invoiceItemTotal: {
    fontSize: 14,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  bottomSpacer: {
    height: 20,
  },
});
