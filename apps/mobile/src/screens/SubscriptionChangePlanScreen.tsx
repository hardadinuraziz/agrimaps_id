import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { Button } from '../components/ui/Button';
import {
  getBillingPlans,
  getSubscriptionById,
  previewPlanChange,
  changeSubscriptionPlan,
  formatMoney,
} from '../services/billing';
import type { OfflineBillingPlan, OfflineSubscription } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params: { subscriptionId: string };
  };
};

type TimingOption = 'IMMEDIATE' | 'NEXT_PERIOD';
type ProrationOption = 'PRORATE' | 'FULL' | 'NONE';

const TIMING_OPTIONS: Array<{ value: TimingOption; label: string }> = [
  { value: 'IMMEDIATE', label: 'Segera (dengan prorasi)' },
  { value: 'NEXT_PERIOD', label: 'Pada periode berikutnya' },
];

const PRORATION_OPTIONS: Array<{ value: ProrationOption; label: string }> = [
  { value: 'PRORATE', label: 'Prorata (kredit/charge proporsional)' },
  { value: 'FULL', label: 'Penuh (bayar penuh baru)' },
  { value: 'NONE', label: 'Tanpa biaya tambahan' },
];

export default function SubscriptionChangePlanScreen({
  navigation,
  route,
}: Props) {
  const { subscriptionId } = route.params;
  const { colors } = useTheme();
  const [plans, setPlans] = useState<OfflineBillingPlan[]>([]);
  const [currentSubscription, setCurrentSubscription] = useState<OfflineSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [timing, setTiming] = useState<TimingOption>('IMMEDIATE');
  const [proration, setProration] = useState<ProrationOption>('PRORATE');
  const [preview, setPreview] = useState<any>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [planList, sub] = await Promise.all([
        getBillingPlans('current'),
        getSubscriptionById(subscriptionId),
      ]);
      setPlans(planList.filter((p) => p.isActive));
      if (sub) {
        setCurrentSubscription(sub);
        setSelectedPlanId(sub.planId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat paket langganan');
    } finally {
      setLoading(false);
    }
  }, [subscriptionId]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePreview = async () => {
    if (!selectedPlanId || !currentSubscription) return;
    if (selectedPlanId === currentSubscription.planId) {
      Alert.alert('Paket Sama', 'Anda sudah menggunakan paket ini.');
      return;
    }
    setPreviewLoading(true);
    try {
      const p = await previewPlanChange(subscriptionId, selectedPlanId, proration);
      setPreview(p);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menampilkan pratinjau prorasi');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedPlanId || !currentSubscription) return;
    if (selectedPlanId === currentSubscription.planId) {
      Alert.alert('Paket Sama', 'Anda sudah menggunakan paket ini.');
      return;
    }
    setSubmitting(true);
    try {
      await changeSubscriptionPlan({
        subscriptionId,
        toPlan: selectedPlanId,
        timing,
        proration,
      });
      Alert.alert('Paket Diubah', 'Paket langganan Anda telah diubah.');
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah paket langganan');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState message="Memuat paket langganan..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (!currentSubscription || plans.length === 0) {
    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState message="Tidak ada paket langganan tersedia" />
      </ScrollView>
    );
  }

  const currentPlan = plans.find((p) => p.id === currentSubscription.planId);
  const availablePlans = plans.filter((p) => p.id !== currentSubscription.planId);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Ubah Paket Langganan
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Pilih paket baru untuk langganan Anda
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Paket Saat Ini</Text>
        <View style={styles.planRow}>
          <Text style={[styles.planName, { color: colors.foreground }]}>
            {currentPlan?.name ?? currentSubscription.planName ?? '—'}
          </Text>
          <Badge variant="secondary">{currentPlan?.intervalType === 'yearly' ? 'Tahunan' : 'Bulanan'}</Badge>
        </View>
        <Text style={[styles.planPrice, { color: colors.mutedForeground }]}>
          {formatMoney(currentPlan?.priceCents ?? 0, currentPlan?.currency ?? 'IDR')} / {currentPlan?.intervalType === 'yearly' ? 'tahun' : 'bulan'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Pilih Paket Baru</Text>
        {availablePlans.map((plan) => {
          const isSelected = selectedPlanId === plan.id;
          const price = formatMoney(plan.priceCents, plan.currency);
          const intervalLabel = plan.intervalType === 'yearly' ? 'tahun' : 'bulan';
          return (
            <TouchableOpacity
              key={plan.id}
              style={[styles.planCard, isSelected && styles.planCardSelected]}
              onPress={() => setSelectedPlanId(plan.id)}
              activeOpacity={0.8}
            >
              <View style={styles.planHeader}>
                <Text style={[styles.planName, { color: colors.foreground }]}>
                  {plan.name}
                </Text>
                <Badge variant="secondary" style={styles.planIntervalBadge}>
                  {plan.intervalCount} {intervalLabel}
                </Badge>
              </View>
              <Text style={[styles.planPrice, { color: colors.foreground }]}>
                {price} / {intervalLabel}
              </Text>
              <View style={styles.checkWrapper}>
                {isSelected ? (
                  <View style={styles.checkSelected}>
                    <Text style={styles.checkText}>✓</Text>
                  </View>
                ) : (
                  <View style={styles.checkUnselected} />
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Waktu Berlaku</Text>
        {TIMING_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            style={[styles.optionRow, timing === opt.value && styles.optionRowSelected]}
            onPress={() => setTiming(opt.value)}
            activeOpacity={0.8}
          >
            <Text style={[styles.optionText, { color: colors.foreground }]}>
              {opt.label}
            </Text>
            {timing === opt.value && (
              <View style={styles.checkSelected}>
                <Text style={styles.checkText}>✓</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Mode Prorasi</Text>
        {PRORATION_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            style={[styles.optionRow, proration === opt.value && styles.optionRowSelected]}
            onPress={() => setProration(opt.value)}
            activeOpacity={0.8}
          >
            <Text style={[styles.optionText, { color: colors.foreground }]}>
              {opt.label}
            </Text>
            {proration === opt.value && (
              <View style={styles.checkSelected}>
                <Text style={styles.checkText}>✓</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.buttonRow}>
        <Button
          onPress={handlePreview}
          disabled={!selectedPlanId || previewLoading || submitting}
          loading={previewLoading}
          variant="outline"
        >
          Pratinjau Prorasi
        </Button>
      </View>

      {preview && (
        <View style={styles.previewCard}>
          <Text style={styles.previewTitle}>Pratinjau Biaya</Text>
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Paket saat ini</Text>
            <Text style={styles.previewValue}>{formatMoney(preview.fromAmountMinor, preview.currency)}</Text>
          </View>
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Paket baru</Text>
            <Text style={styles.previewValue}>{formatMoney(preview.toAmountMinor, preview.currency)}</Text>
          </View>
          {preview.chargeMinor > 0 && (
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Biaya tambahan</Text>
              <Text style={[styles.previewValue, { color: '#dc2626' }]}>
                +{formatMoney(preview.chargeMinor, preview.currency)}
              </Text>
            </View>
          )}
          {preview.creditMinor > 0 && (
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Kredit</Text>
              <Text style={[styles.previewValue, { color: '#059669' }]}>
                -{formatMoney(preview.creditMinor, preview.currency)}
              </Text>
            </View>
          )}
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Total yang akan dibayar</Text>
            <Text style={[styles.previewTotal, { color: colors.foreground }]}>
              {formatMoney(Math.max(0, preview.chargeMinor - preview.creditMinor), preview.currency)}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.buttonRow}>
        <Button
          onPress={handleSubmit}
          disabled={!selectedPlanId || !preview || submitting}
          loading={submitting}
        >
          Konfirmasi Ubah Paket
        </Button>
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
    marginBottom: 24,
  },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  subtitle: { fontSize: 14, marginTop: 4 },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 12,
  },
  planRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  planName: { fontSize: 18, fontWeight: '700' },
  planIntervalBadge: {
    marginLeft: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  planPrice: { fontSize: 20, fontWeight: '700' },
  planCard: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planCardSelected: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  checkWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  checkSelected: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkUnselected: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#fff',
  },
  checkText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  optionRowSelected: {
    backgroundColor: '#eff6ff',
  },
  optionText: { fontSize: 15 },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  previewCard: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 12,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  previewLabel: { fontSize: 14, color: '#64748b' },
  previewValue: { fontSize: 14, color: '#0f172a', fontWeight: '600' },
  previewTotal: { fontSize: 16, fontWeight: '700' },
  bottomSpacer: { height: 20 },
});
