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
import { CategoryBadge } from '../components/ui/CategoryBadge';
import { LoadingState, ErrorState } from '../components/ui/StateViews';
import {
  getFinancialCategories,
  createFinancialTransaction,
  formatMoney,
} from '../services/finance';
import type { OfflineFinancialCategory } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function TransactionFormScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [categories, setCategories] = useState<OfflineFinancialCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [amountCents, setAmountCents] = useState<string>('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().split('T')[0],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getFinancialCategories('current');
      setCategories(data);
      if (data.length > 0) {
        setCategoryId(data[0].id);
        setType(data[0].type);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat kategori');
    } finally {
      setLoading(false);
    }
  }, []);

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
    setSubmitting(true);
    try {
      await createFinancialTransaction(
        {
          categoryId,
          type,
          amountCents: amount,
          currency: 'IDR',
          description: description || null,
          notes: notes || null,
          transactionDate,
        },
        'current',
      );
      navigation.goBack();
    } catch (err) {
      Alert.alert(
        'Gagal Simpan',
        err instanceof Error ? err.message : 'Gagal menyimpan transaksi',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState message="Memuat kategori..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  const filteredCategories = categories.filter((c) => c.type === type);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            Tambah Transaksi
          </Text>
        </View>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Tipe Transaksi
          </Text>
          <View style={styles.typeRow}>
            <TouchableOpacity
              style={[
                styles.typeButton,
                type === 'income' && styles.typeButtonActive,
              ]}
              onPress={() => setType('income')}
              activeOpacity={0.7}
            >
              <Text style={[styles.typeButtonText, { color: type === 'income' ? '#fff' : colors.foreground }]}>
                Pemasukan
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.typeButton,
                type === 'expense' && styles.typeButtonActive,
              ]}
              onPress={() => setType('expense')}
              activeOpacity={0.7}
            >
              <Text style={[styles.typeButtonText, { color: type === 'expense' ? '#fff' : colors.foreground }]}>
                Pengeluaran
              </Text>
            </TouchableOpacity>
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Kategori
          </Text>
          <View style={styles.categoryGrid}>
            {filteredCategories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryButton,
                  categoryId === cat.id && styles.categoryButtonActive,
                ]}
                onPress={() => setCategoryId(cat.id)}
                activeOpacity={0.7}
              >
                <CategoryBadge
                  name={cat.name}
                  color={cat.color}
                  type={cat.type}
                />
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Jumlah (Rp)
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
            Deskripsi
          </Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            onChangeText={setDescription}
            value={description}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Tanggal Transaksi
          </Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            onChangeText={setTransactionDate}
            value={transactionDate}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Catatan
          </Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            onChangeText={setNotes}
            value={notes}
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
            disabled={submitting || !categoryId || !amountCents}
            loading={submitting}
            style={styles.button}
          >
            Simpan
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
  typeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  typeButtonActive: {
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryButtonActive: {
    transform: [{ scale: 1.05 }],
  },
  input: {
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 48,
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
