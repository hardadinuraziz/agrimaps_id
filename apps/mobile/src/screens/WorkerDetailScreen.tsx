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
import { workerRepository } from '../services/repositories';
import type { OfflineWorker } from '../types/offline';
import { Button } from '../components/ui/Button';
import { WorkerStatusBadge } from '../components/ui/WorkerStatusBadge';
import { useTheme } from '../theme/ThemeProvider';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params: { workerId: string };
  };
};

export default function WorkerDetailScreen({
  navigation,
  route,
}: Props) {
  const { workerId } = route.params;
  const { colors } = useTheme();
  const [worker, setWorker] = useState<OfflineWorker | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const w = await workerRepository.getById(workerId);
      if (w) {
        setWorker(w);
      } else {
        setError('Pekerja tidak ditemukan');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load worker');
    } finally {
      setLoading(false);
    }
  }, [workerId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleEdit = () => {
    if (!worker) return;
    navigation.navigate('WorkerForm');
  };

  const handleDelete = async () => {
    if (!worker) return;
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Hapus Pekerja',
        'Apakah Anda yakin ingin menghapus pekerja ini?',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Hapus', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (!confirmed) return;
    try {
      await workerRepository.softDelete(workerId);
      navigation.goBack();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menghapus pekerja',
      );
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  const w = worker!;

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
          <Text style={styles.headerTitle}>{w.name}</Text>
          <WorkerStatusBadge status={w.status} />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Detail</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Nama</Text>
          <Text style={styles.detailValue}>{w.name}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Role</Text>
          <Text style={styles.detailValue}>{w.role}</Text>
        </View>
        {w.phone && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Telepon</Text>
            <Text style={styles.detailValue}>{w.phone}</Text>
          </View>
        )}
        {w.email && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Email</Text>
            <Text style={styles.detailValue}>{w.email}</Text>
          </View>
        )}
        {w.hireDate && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Tanggal Masuk</Text>
            <Text style={styles.detailValue}>{w.hireDate}</Text>
          </View>
        )}
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Status Sinkronisasi</Text>
          <Text style={[
            styles.detailValue,
            w.syncStatus === 'synced'
              ? { color: '#059669' }
              : { color: '#64748b' },
          ]}>
            {w.syncStatus}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Dibuat pada</Text>
          <Text style={styles.detailValue}>{w.createdAt ?? '—'}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={handleEdit}
          activeOpacity={0.7}
        >
          <Text style={styles.actionButtonText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={handleDelete}
          activeOpacity={0.7}
        >
          <Text style={styles.actionButtonText}>Hapus</Text>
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
  },
  actionButton: {
    flex: 1,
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
    fontSize: 14,
    fontWeight: '600',
  },
  bottomSpacer: {
    height: 20,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
    textAlign: 'center',
  },
});
