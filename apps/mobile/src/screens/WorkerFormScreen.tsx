import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { workerRepository } from '../services/repositories';
import { getOrgId } from '../services/syncEngine';
import type { OfflineWorker, WorkerFormInput } from '../types/offline';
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

export default function WorkerFormScreen({
  navigation,
}: Props) {
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [role, setRole] = useState<OfflineWorker['role']>('field_worker');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<OfflineWorker['status']>('active');
  const [hireDate, setHireDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const orgId = await getOrgId();
      if (!orgId) {
        setError('Organisasi tidak tersedia. Silakan login ulang.');
        setLoading(false);
        return;
      }

      const worker: OfflineWorker = {
        id: `wrk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name,
        role,
        phone: phone || undefined,
        email: email || undefined,
        status,
        hireDate: hireDate ?? undefined,
        organizationId: orgId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        deletedAt: null,
        syncStatus: 'pending',
        syncVersion: 0,
      };

      await workerRepository.upsert(worker);
      navigation.goBack();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan pekerja',
      );
    } finally {
      setLoading(false);
    }
  }, [name, role, phone, email, status, hireDate, navigation]);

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
        <Text style={styles.headerTitle}>Tambah Pekerja</Text>
        <Text style={styles.headerSubtitle}>Isi data pekerja baru</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Informasi Pribadi</Text>
        <Input
          value={name}
          onChangeText={setName}
          placeholder="Nama lengkap pekerja"
          label="Nama"
        />
        <Input
          value={phone}
          onChangeText={setPhone}
          placeholder="Nomor telepon"
          label="Telepon"
          keyboardType="phone-pad"
        />
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="Email (opsional)"
          label="Email"
          keyboardType="email-address"
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Detail Pekerjaan</Text>
        <View style={styles.roleSelector}>
          {WORKER_ROLES.map((r) => (
            <TouchableOpacity
              key={r.value}
              style={[
                styles.roleButton,
                role === r.value
                  ? { backgroundColor: colors.primary, borderColor: colors.primary }
                  : { backgroundColor: '#fff', borderColor: colors.border },
              ]}
              onPress={() => setRole(r.value)}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.roleLabel,
                role === r.value ? { color: '#fff' } : { color: colors.foreground },
              ]}>
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.statusSelector}>
          <Text style={styles.statusLabel}>Status</Text>
          <View style={styles.statusOptions}>
            {(['active', 'inactive', 'on_leave'] as const).map((s) => (
              <TouchableOpacity
                key={s}
                style={[
                  styles.statusButton,
                  status === s
                    ? { backgroundColor: colors.primary, borderColor: colors.primary }
                    : { backgroundColor: '#fff', borderColor: colors.border },
                ]}
                onPress={() => setStatus(s)}
                activeOpacity={0.7}
              >
                <Text style={[
                  styles.statusText,
                  status === s ? { color: '#fff' } : { color: colors.foreground },
                ]}>
                  {s === 'active' ? 'Aktif' : s === 'inactive' ? 'Tidak Aktif' : 'Cuti'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <View style={styles.dateRow}>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => {
              // Date picker placeholder - in production use react-native-date-picker
              setHireDate(new Date().toISOString().split('T')[0]);
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.dateButtonText}>
              {hireDate ? `Tanggal Masuk: ${hireDate}` : 'Setel Tanggal Masuk'}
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
        disabled={loading || !name}
      >
        <Text style={styles.saveButtonText}>
          {loading ? 'Menyimpan...' : 'Simpan Pekerja'}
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
  roleSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  roleButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 90,
  },
  roleLabel: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  statusSelector: {
    marginBottom: 12,
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 8,
  },
  statusOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  statusButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
  },
  statusText: {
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
