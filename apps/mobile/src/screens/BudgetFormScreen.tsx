import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorState } from '../components/ui/StateViews';
import {
  getFinancialCategories,
  getFinancialBudgets,
  createFinancialBudget,
} from '../services/finance';
import type { OfflineFinancialCategory } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params?: { budgetId?: string };
  };
};

const MONTHS = [
  { value: '01', label: 'Januari' },
  { value: '02', label: 'Februari' },
  { value: '03', label: 'Maret' },
  { value: '04', label: 'April' },
  { value: '05', label: 'Mei' },
  { value: '06', label: 'Juni' },
  { value: '07', label: 'Juli' },
  { value: '08', label: 'Agustus' },
  { value: '09', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
];

export default function BudgetFormScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [categoryId, setCategoryId] = useState<string>('');
  const [amountCents, setAmountCents] = useState<string>('');
  const [currency, setCurrency] = useState('IDR');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');

  const editId = route.params?.budgetId ?? null;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, budgets] = await Promise.all([
        getFinancialCategories('current'),
        getFinancialBudgets('current'),
      ]);
      setCategories(
        cats.filter((c) => c.type === 'expense').map((c) => ({ id: c.id, name: c.name })),
      );
      if (editId) {
        const existing = budgets.find((b) => b.id === editId);
        if (existing) {
          setCategoryId(existing.categoryId);
          setAmountCents(existing.amountCents.toString());
          setCurrency(existing.currency);
          setPeriodStart(existing.periodStart);
          setPeriodEnd(existing.periodEnd);
        }
      }
      if (!periodStart) {
        const now = new Date();
        setPeriodStart(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        setPeriodEnd(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }, [editId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async () => {
    if (!categoryId) {
      Alert.alert('Pilih kategori');
      return;
    }
    const amount = Number(amountCents);
    if (!amount || amount <= 0) {
      Alert.alert('Masukkan jumlah yang valid');
      return;
    }
    if (!periodStart || !periodEnd) {
      Alert.alert('Pilih periode anggaran');
      return;
    }
    setSubmitting(true);
    try {
      await createFinancialBudget(
        {
          categoryId,
          amountCents: amount,
          currency,
          periodStart,
          periodEnd,
        },
        'current',
      );
      navigation.goBack();
    } catch (err) {
      Alert.alert(
        'Gagal Simpan',
        err instanceof Error ? err.message : 'Gagal menyimpan anggaran',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState message="Memuat data..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            {editId ? 'Edit Anggaran' : 'Tambah Anggaran'}
          </Text>
        </View>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Kategori
          </Text>
          <Text style={[styles.input, { color: colors.foreground }]}>
            {categories.find((c) => c.id === categoryId)?.name ?? '(pilih kategori)'}
          </Text>
          <TouchableOpacity
            style={[styles.categorySelect, { borderColor: colors.border }]}
            onPress={() => {
              // In a real app, this would open a category picker
              Alert.alert('Pilih kategori dari daftar yang tersedia');
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              Kategori yang dipilih: {categoryId || 'Belum dipilih'}
            </Text>
          </TouchableOpacity>
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Jumlah Anggaran (Rp)
          </Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            onChangeText={setAmountCents}
            value={amountCents}
            keyboardType="numeric"
          />
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Mata Uang
          </Text>
          <TouchableOpacity
            style={[styles.currencySelect, { borderColor: colors.border }]}
            onPress={() => {
              const next = currency === 'IDR' ? 'USD' : 'IDR';
              setCurrency(next);
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              Mata uang: {currency}
            </Text>
          </TouchableOpacity>
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Periode Mulai
          </Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            onChangeText={setPeriodStart}
            value={periodStart}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Periode Berakhir
          </Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            onChangeText={setPeriodEnd}
            value={periodEnd}
          />
        </Card>

        <View style={styles.buttonRow}>
          <Button
            variant="outline"
            onPress={() => navigation.goBack()}
            disabled={submitting}
            style={styles.button}
          >
            Batal
          </Button>
          <Button
            onPress={handleSubmit}
            disabled={submitting || !categoryId || !amountCents || !periodStart || !periodEnd}
            loading={submitting}
            style={styles.button}
          >
            {editId ? 'Simpan Perubahan' : 'Simpan'}
          </Button>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </KeyboardAvoidingView>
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
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  card: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    color: '#0f172a',
  },
  input: {
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 48,
  },
  categorySelect: {
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
    minHeight: 48,
  },
  currencySelect: {
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
    minHeight: 48,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meta: {
    fontSize: 14,
    color: '#64748b',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  button: {
    flex: 1,
  },
  bottomSpacer: {
    height: 20,
  },
});
