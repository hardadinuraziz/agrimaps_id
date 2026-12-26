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
  createSubscription,
  formatMoney,
} from '../services/billing';
import type { OfflineBillingPlan } from '../types/offline';
import { SubscriptionFormInput } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

export default function SubscribeScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [plans, setPlans] = useState<OfflineBillingPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getBillingPlans('current');
      setPlans(data.filter((p) => p.isActive));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat paket langganan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubscribe = async () => {
    if (!selectedPlanId) {
      Alert.alert('Pilih Paket', 'Silakan pilih paket langganan terlebih dahulu.');
      return;
    }
    const plan = plans.find((p) => p.id === selectedPlanId);
    if (!plan) return;

    setSubmitting(true);
    try {
      const now = new Date();
      const periodEnd = plan.intervalType === 'yearly'
        ? addMonths(now, 12 * plan.intervalCount)
        : addMonths(now, plan.intervalCount);

      const input: SubscriptionFormInput = {
        planId: plan.id,
        status: 'active',
        currentPeriodStart: now.toISOString(),
        currentPeriodEnd: periodEnd.toISOString(),
        cancelAtPeriodEnd: false,
      };

      await createSubscription(input, 'current');
      setSubmitting(false);
      Alert.alert(
        'Langganan Berhasil',
        `Anda telah berlangganan paket ${plan.name}.`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ],
      );
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : 'Gagal membuat langganan');
    }
  };

  if (loading) {
    return <LoadingState message="Memuat paket langganan..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (plans.length === 0) {
    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState message="Tidak ada paket langganan tersedia" />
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
          Pilih Paket Langganan
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Pilih paket yang sesuai dengan kebutuhan pertanian Anda
        </Text>
      </View>

      {plans.map((plan) => {
        const price = formatMoney(plan.priceCents, plan.currency);
        const intervalLabel = plan.intervalType === 'yearly' ? 'tahun' : 'bulan';
        const isSelected = selectedPlanId === plan.id;
        return (
          <TouchableOpacity
            key={plan.id}
            style={[
              styles.planCard,
              isSelected && styles.planCardSelected,
            ]}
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
            <Text style={[styles.planDesc, { color: colors.mutedForeground }]}>
              {plan.description ?? '—'}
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

      <View style={styles.buttonRow}>
        <Button
          onPress={handleSubscribe}
          disabled={!selectedPlanId || submitting}
          loading={submitting}
        >
          Langgan Sekarang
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
  planName: { fontSize: 18, fontWeight: '700' },
  planIntervalBadge: {
    marginLeft: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  planPrice: { fontSize: 20, fontWeight: '700' },
  planDesc: { fontSize: 13, marginTop: 4 },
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
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  bottomSpacer: { height: 20 },
});
