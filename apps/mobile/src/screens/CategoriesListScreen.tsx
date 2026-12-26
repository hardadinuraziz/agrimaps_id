import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import {
  getFinancialCategories,
  deleteFinancialCategory,
  formatMoney,
} from '../services/finance';
import type { OfflineFinancialCategory } from '../types/offline';

type Props = {
  navigation: any;
};

export default function CategoriesListScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [categories, setCategories] = useState<OfflineFinancialCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getFinancialCategories('current');
      setCategories(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat kategori');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddCategory = () => {
    navigation.navigate('CategoryForm');
  };

  const handleDelete = async (id: string) => {
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Hapus Kategori',
        'Yakin ingin menghapus kategori ini? Transaksi yang terkait akan dihapus juga.',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Hapus', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (confirmed) {
      try {
        await deleteFinancialCategory(id);
        await load();
      } catch (err) {
        Alert.alert(
          'Gagal Hapus',
          err instanceof Error ? err.message : 'Gagal menghapus kategori',
        );
      }
    }
  };

  if (loading) {
    return <LoadingState message="Memuat kategori..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  const incomeCats = categories.filter((c) => c.type === 'income');
  const expenseCats = categories.filter((c) => c.type === 'expense');

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Kategori Keuangan
        </Text>
        <Button onPress={handleAddCategory} size="sm">
          Tambah
        </Button>
      </View>

      {incomeCats.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Pemasukan
          </Text>
          {incomeCats.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.categoryRow, { backgroundColor: colors.card }]}
              onPress={() =>
                navigation.navigate('CategoryForm', { categoryId: cat.id })
              }
              activeOpacity={0.7}
            >
              <View style={[styles.colorDot, { backgroundColor: cat.color }]} />
              <Text style={[styles.categoryName, { color: colors.foreground }]}>
                {cat.name}
              </Text>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                {formatMoney(0, 'IDR')} (0 transaksi)
              </Text>
              <TouchableOpacity
                onPress={() => handleDelete(cat.id)}
                activeOpacity={0.7}
                style={styles.deleteButton}
              >
                <Text style={[styles.deleteText, { color: colors.destructive }]}>
                  Hapus
                </Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {expenseCats.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Pengeluaran
          </Text>
          {expenseCats.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.categoryRow, { backgroundColor: colors.card }]}
              onPress={() =>
                navigation.navigate('CategoryForm', { categoryId: cat.id })
              }
              activeOpacity={0.7}
            >
              <View style={[styles.colorDot, { backgroundColor: cat.color }]} />
              <Text style={[styles.categoryName, { color: colors.foreground }]}>
                {cat.name}
              </Text>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                {formatMoney(0, 'IDR')} (0 transaksi)
              </Text>
              <TouchableOpacity
                onPress={() => handleDelete(cat.id)}
                activeOpacity={0.7}
                style={styles.deleteButton}
              >
                <Text style={[styles.deleteText, { color: colors.destructive }]}>
                  Hapus
                </Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>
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
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
    color: '#0f172a',
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    marginBottom: 12,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  categoryName: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  meta: {
    fontSize: 13,
    marginLeft: 8,
  },
  deleteButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  deleteText: {
    fontSize: 13,
    fontWeight: '600',
  },
  bottomSpacer: {
    height: 20,
  },
});
