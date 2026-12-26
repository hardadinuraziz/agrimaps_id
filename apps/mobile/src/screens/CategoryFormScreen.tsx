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
  createFinancialCategory,
} from '../services/finance';
import type { OfflineFinancialCategory } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params?: { categoryId?: string };
  };
};

export default function CategoryFormScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const [categories, setCategories] = useState<OfflineFinancialCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [name, setName] = useState('');
  const [color, setColor] = useState('#6b7280');

  const editId = route.params?.categoryId ?? null;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getFinancialCategories('current');
      setCategories(data);
      if (editId) {
        const existing = data.find((c) => c.id === editId);
        if (existing) {
          setType(existing.type);
          setName(existing.name);
          setColor(existing.color);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat kategori');
    } finally {
      setLoading(false);
    }
  }, [editId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Masukkan nama kategori');
      return;
    }
    setSubmitting(true);
    try {
      await createFinancialCategory(
        { name: name.trim(), type, color },
        'current',
      );
      navigation.goBack();
    } catch (err) {
      Alert.alert(
        'Gagal Simpan',
        err instanceof Error ? err.message : 'Gagal menyimpan kategori',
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

  const colorsAvailable = [
    '#ef4444', '#f59e0b', '#16a34a', '#10b981', '#3b82f6', '#6366f1',
    '#ec4899', '#8b5cf6', '#6b7280', '#14b8a6', '#f97316',
  ];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            {editId ? 'Edit Kategori' : 'Tambah Kategori'}
          </Text>
        </View>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Nama Kategori
          </Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            onChangeText={setName}
            value={name}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Tipe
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
            Warna
          </Text>
          <View style={styles.colorGrid}>
            {colorsAvailable.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.colorButton,
                  color === c && styles.colorButtonActive,
                ]}
                onPress={() => setColor(c)}
                activeOpacity={0.7}
              >
                <View style={[styles.colorDot, { backgroundColor: c }]} />
              </TouchableOpacity>
            ))}
          </View>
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
            disabled={submitting || !name.trim()}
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
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  colorButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorButtonActive: {
    transform: [{ scale: 1.1 }],
  },
  colorDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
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
