import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { taskRepository } from '../services/repositories';
import { workerRepository } from '../services/repositories';
import type { OfflineTask, TaskFormInput } from '../types/offline';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useTheme } from '../theme/ThemeProvider';
import { Alert } from 'react-native';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

const WORKER_ROLES: Array<{ value: string; label: string }> = [
  { value: 'field_worker', label: 'Pekerja Lapangan' },
  { value: 'supervisor', label: 'Supervisor' },
  { value: 'manager', label: 'Manajer' },
  { value: 'driver', label: 'Sopir' },
  { value: 'technician', label: 'Teknisi' },
];

export default function TaskFormScreen({
  navigation,
}: Props) {
  const { colors } = useTheme();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<OfflineTask['status']>('pending');
  const [priority, setPriority] = useState<OfflineTask['priority']>('medium');
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [workerId, setWorkerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [workers, setWorkers] = useState<Array<{ id: string; name: string }>>([]);

  const loadWorkers = useCallback(async () => {
    try {
      const allWorkers = await workerRepository.getAll('current');
      setWorkers(allWorkers.map((w) => ({ id: w.id, name: w.name })));
    } catch {
      setWorkers([]);
    }
  }, []);

  const save = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const task: OfflineTask = {
        id: `tsk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        title,
        description: description || undefined,
        fieldId: undefined,
        workerId: workerId || undefined,
        status,
        priority,
        dueDate: dueDate ?? undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        deletedAt: null,
        syncStatus: 'pending',
        syncVersion: 0,
      };

      await taskRepository.upsert(task);
      navigation.goBack();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan tugas',
      );
    } finally {
      setLoading(false);
    }
  }, [title, description, status, priority, dueDate, workerId, navigation]);

  React.useEffect(() => {
    loadWorkers();
  }, [loadWorkers]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Menyimpan...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Buat Tugas</Text>
        <Text style={styles.headerSubtitle}>Isi detail tugas baru</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Informasi Tugas</Text>
        <Input
          value={title}
          onChangeText={setTitle}
          placeholder="Judul tugas"
          label="Judul"
        />
        <Input
          value={description}
          onChangeText={setDescription}
          placeholder="Deskripsi tugas (opsional)"
          label="Deskripsi"
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Prioritas & Status</Text>
        <View style={styles.selectorRow}>
          <View style={styles.selectorItem}>
            <Text style={styles.selectorLabel}>Prioritas</Text>
            <View style={styles.selectorOptions}>
              {(['low', 'medium', 'high'] as const).map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[
                    styles.optionButton,
                    priority === p
                      ? { backgroundColor: colors.primary, borderColor: colors.primary }
                      : { backgroundColor: '#fff', borderColor: colors.border },
                  ]}
                  onPress={() => setPriority(p)}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.optionText,
                    priority === p ? { color: '#fff' } : { color: colors.foreground },
                  ]}>
                    {p === 'low' ? 'Rendah' : p === 'medium' ? 'Sedang' : 'Tinggi'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <View style={styles.selectorItem}>
            <Text style={styles.selectorLabel}>Status</Text>
            <View style={styles.selectorOptions}>
              {(['pending', 'in_progress', 'completed', 'cancelled'] as const).map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[
                    styles.optionButton,
                    status === s
                      ? { backgroundColor: colors.primary, borderColor: colors.primary }
                      : { backgroundColor: '#fff', borderColor: colors.border },
                  ]}
                  onPress={() => setStatus(s)}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.optionText,
                    status === s ? { color: '#fff' } : { color: colors.foreground },
                  ]}>
                    {s === 'pending' ? 'Tertunda' : s === 'in_progress' ? 'Sedang Berlangsung' : s === 'completed' ? 'Selesai' : 'Dibatalkan'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Penugasan & Tanggal</Text>
        <View style={styles.workerSelector}>
          <Text style={styles.workerSelectorLabel}>Pekerja</Text>
          {workers.length === 0 ? (
            <Text style={styles.noWorkers}>Tidak ada pekerja tersedia</Text>
          ) : (
            <View style={styles.workerOptions}>
              {workers.map((w) => (
                <TouchableOpacity
                  key={w.id}
                  style={[
                    styles.workerOption,
                    workerId === w.id
                      ? { backgroundColor: colors.primary, borderColor: colors.primary }
                      : { backgroundColor: '#fff', borderColor: colors.border },
                  ]}
                  onPress={() => setWorkerId(w.id)}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.workerOptionText,
                    workerId === w.id ? { color: '#fff' } : { color: colors.foreground },
                  ]}>
                    {w.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
        <View style={styles.dateRow}>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => {
              setDueDate(new Date().toISOString().split('T')[0]);
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.dateButtonText}>
              {dueDate ? `Jatuh Tempo: ${dueDate}` : 'Setel Tanggal Jatuh Tempo'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.saveButton, loading && styles.saveButtonDisabled]}
        onPress={save}
        activeOpacity={0.7}
        disabled={loading || !title}
      >
        <Text style={styles.saveButtonText}>
          {loading ? 'Menyimpan...' : 'Simpan Tugas'}
        </Text>
      </TouchableOpacity>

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
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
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
  selectorRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  selectorItem: {
    flex: 1,
  },
  selectorLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 8,
  },
  selectorOptions: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  optionButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
  },
  optionText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  workerSelector: {
    marginBottom: 12,
  },
  workerSelectorLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 8,
  },
  noWorkers: {
    fontSize: 13,
    color: '#64748b',
    fontStyle: 'italic',
  },
  workerOptions: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  workerOption: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 90,
  },
  workerOptionText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  dateRow: {
    marginBottom: 12,
  },
  dateButton: {
    backgroundColor: '#f3f4f6',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  dateButtonText: {
    fontSize: 14,
    color: '#64748b',
  },
  errorContainer: {
    padding: 8,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    marginTop: 8,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 13,
    textAlign: 'center',
  },
  saveButton: {
    backgroundColor: '#059669',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 8,
    color: '#64748b',
  },
});
