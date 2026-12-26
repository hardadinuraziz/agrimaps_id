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
import {
  getSubscriptionById,
  changeSubscriptionPlan,
  reactivateSubscription,
  renewSubscription,
} from '../services/billing';
import type { OfflineSubscription } from '../types/offline';
import { SUBSCRIPTION_STATUS_LABELS } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params: { subscriptionId: string };
  };
};

export default function SubscriptionDetailScreen({
  navigation,
  route,
}: Props) {
  const { subscriptionId } = route.params;
  const { colors } = useTheme();
  const [subscription, setSubscription] = useState<OfflineSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reactivating, setReactivating] = useState(false);
  const [renewing, setRenewing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sub = await getSubscriptionById(subscriptionId);
      if (sub) {
        setSubscription(sub);
      } else {
        setError('Langganan tidak ditemukan');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail langganan');
    } finally {
      setLoading(false);
    }
  }, [subscriptionId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleChangePlan = () => {
    if (!subscription) return;
    navigation.navigate('SubscriptionChangePlan', { subscriptionId });
  };

  const handleReactivate = async () => {
    if (!subscription) return;
    setReactivating(true);
    try {
      await reactivateSubscription(subscriptionId);
      Alert.alert('Langganan Diaktifkan Ulang', 'Langganan Anda telah diaktifkan kembali.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengaktifkan ulang langganan');
    } finally {
      setReactivating(false);
    }
  };

  const handleRenew = async () => {
    if (!subscription) return;
    setRenewing(true);
    try {
      await renewSubscription(subscriptionId);
      Alert.alert('Langganan Diperpanjang', 'Langganan Anda telah diperpanjang.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperpanjang langganan');
    } finally {
      setRenewing(false);
    }
  };

  const handleCancel = async () => {
    if (!subscription) return;
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Batalkan Langganan',
        'Apakah Anda yakin ingin membatalkan langganan ini?',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Batalkan', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (!confirmed) return;
    try {
      navigation.goBack();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal membatalkan langganan',
      );
    }
  };

  if (loading) {
    return <LoadingState message="Memuat detail langganan..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (!subscription) {
    return <EmptyState message="Langganan tidak tersedia" />;
  }

  const statusLabel = SUBSCRIPTION_STATUS_LABELS[subscription.status] ?? subscription.status;
  const canReactivate = subscription.status === 'past_due' || subscription.status === 'incomplete';
  const canRenew = subscription.status === 'active' || subscription.status === 'trialing';
  const canChangePlan = subscription.status === 'active' || subscription.status === 'trialing';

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
            {subscription.planName ?? subscription.planId ?? 'Langganan'}
          </Text>
          <Badge
            variant={
              subscription.status === 'active' ? 'default' : subscription.status === 'canceled' ? 'destructive' : 'secondary'
            }
          >
            {statusLabel}
          </Badge>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Detail Langganan</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Paket</Text>
          <Text style={styles.detailValue}>{subscription.planName ?? subscription.planId ?? '—'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Kode Paket</Text>
          <Text style={styles.detailValue}>{subscription.planCode ?? '—'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Status</Text>
          <Text style={styles.detailValue}>{statusLabel}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Periode Mulai</Text>
          <Text style={styles.detailValue}>{new Date(subscription.currentPeriodStart).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Periode Berakhir</Text>
          <Text style={styles.detailValue}>{new Date(subscription.currentPeriodEnd).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}</Text>
        </View>
        {subscription.trialStart && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Trial Mulai</Text>
            <Text style={styles.detailValue}>{subscription.trialStart}</Text>
          </View>
        )}
        {subscription.trialEnd && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Trial Berakhir</Text>
            <Text style={styles.detailValue}>{subscription.trialEnd}</Text>
          </View>
        )}
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Batalkan pada Akhir Periode</Text>
          <Text style={styles.detailValue}>
            {subscription.cancelAtPeriodEnd ? 'Ya' : 'Tidak'}
          </Text>
        </View>
        {subscription.canceledAt && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Dibatalkan pada</Text>
            <Text style={styles.detailValue}>{subscription.canceledAt}</Text>
          </View>
        )}
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Status Sinkronisasi</Text>
          <Text style={[
            styles.detailValue,
            subscription.syncStatus === 'synced'
              ? { color: '#059669' }
              : { color: '#64748b' },
          ]}>
            {subscription.syncStatus}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Dibuat pada</Text>
          <Text style={styles.detailValue}>{subscription.createdAt ?? '—'}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        {canChangePlan && (
          <TouchableOpacity
            style={[styles.actionButton, styles.editButton]}
            onPress={handleChangePlan}
            activeOpacity={0.7}
          >
            <Text style={styles.actionButtonText}>Ubah Paket</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => navigation.navigate('AddOns', { subscriptionId })}
          activeOpacity={0.7}
        >
            <Text style={styles.actionButtonText}>Kelola Add-on</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => navigation.navigate('PlanChanges', { subscriptionId })}
          activeOpacity={0.7}
        >
          <Text style={styles.actionButtonText}>Riwayat Paket</Text>
        </TouchableOpacity>
        {canRenew && (
          <TouchableOpacity
            style={[styles.actionButton, styles.editButton]}
            onPress={handleRenew}
            activeOpacity={0.7}
            disabled={renewing}
          >
            <Text style={styles.actionButtonText}>{renewing ? 'Memperpanjang...' : 'Perpanjang'}</Text>
          </TouchableOpacity>
        )}
        {canReactivate && (
          <TouchableOpacity
            style={[styles.actionButton, styles.editButton]}
            onPress={handleReactivate}
            activeOpacity={0.7}
            disabled={reactivating}
          >
            <Text style={styles.actionButtonText}>{reactivating ? 'Mengaktifkan...' : 'Aktifkan Ulang'}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={handleCancel}
          activeOpacity={0.7}
        >
          <Text style={styles.actionButtonText}>Batalkan Langganan</Text>
        </TouchableOpacity>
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
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  actionButton: {
    flex: 1,
    minWidth: 120,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  deleteButton: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  bottomSpacer: {
    height: 20,
  },
});
