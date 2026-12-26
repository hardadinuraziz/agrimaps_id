import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { BudgetProgressBar } from '../components/ui/BudgetProgressBar';
import { formatMoney } from '../services/finance';
import {
  getFinancialBudgets,
  deleteFinancialBudget,
  getFinancialTransactions,
} from '../services/finance';
import type { OfflineFinancialBudget } from '../types/offline';

type Props = {
  navigation: any;
};

export default function BudgetsListScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [budgets, setBudgets] = useState<OfflineFinancialBudget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [budgetsData, transactions] = await Promise.all([
        getFinancialBudgets('current'),
        getFinancialTransactions('current'),
      ]);
      setBudgets(budgetsData);
      // Compute spent per category from transactions
      const spentByCategory = new Map<string, number>();
      for (const t of transactions) {
        if (t.type === 'expense' && t.categoryId) {
          const current = spentByCategory.get(t.categoryId) ?? 0;
          spentByCategory.set(t.categoryId, current + t.amountCents);
        }
      }
      // Attach spent to budgets via closure in render
      (BudgetsListScreen as any).spentByCategory = spentByCategory;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat anggaran');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddBudget = () => {
    navigation.navigate('BudgetForm');
  };

  const handleDelete = async (id: string) => {
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Hapus Anggaran',
        'Yakin ingin menghapus anggaran ini?',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Hapus', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (confirmed) {
      try {
        await deleteFinancialBudget(id);
        await load();
      } catch (err) {
        Alert.alert(
          'Gagal Hapus',
          err instanceof Error ? err.message : 'Gagal menghapus anggaran',
        );
      }
    }
  };

  const spentByCategory = (BudgetsListScreen as any).spentByCategory ?? new Map<string, number>();

  if (loading) {
    return <LoadingState message="Memuat anggaran..." />;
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
          Anggaran Keuangan
        </Text>
        <Button onPress={handleAddBudget} size="sm">
          Tambah
        </Button>
      </View>

      {budgets.length === 0 ? (
        <EmptyState message="Belum ada anggaran yang disetel" />
      ) : (
        budgets.map((budget) => {
          const spentCents = spentByCategory.get(budget.categoryId) ?? 0;
          return (
            <TouchableOpacity
              key={budget.id}
              style={[styles.card, { backgroundColor: colors.card }]}
              onPress={() => navigation.navigate('BudgetForm', { budgetId: budget.id })}
              activeOpacity={0.7}
            >
              <View style={styles.headerRow}>
                <Text style={[styles.budgetTitle, { color: colors.foreground }]}>
                  Anggaran {budget.categoryId}
                </Text>
                <TouchableOpacity
                  onPress={() => handleDelete(budget.id)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.deleteText, { color: colors.destructive }]}>
                    Hapus
                  </Text>
                </TouchableOpacity>
              </View>
              <BudgetProgressBar
                categoryName={`Kategori ${budget.categoryId}`}
                spentCents={spentCents}
                budgetCents={budget.amountCents}
                currency={budget.currency}
              />
              <View style={styles.periodRow}>
                <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                  {new Date(budget.periodStart).toLocaleDateString('id-ID')} -
                  {new Date(budget.periodEnd).toLocaleDateString('id-ID')}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })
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
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  card: {
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    backgroundColor: '#fff',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  budgetTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  deleteText: {
    fontSize: 13,
    fontWeight: '600',
  },
  periodRow: {
    marginTop: 8,
  },
  meta: {
    fontSize: 12,
  },
  bottomSpacer: {
    height: 20,
  },
});
