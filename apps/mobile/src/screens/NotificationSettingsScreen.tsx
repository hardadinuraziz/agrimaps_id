import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { notificationPreferenceRepository } from '../services/repositories';
import { upsertNotificationPreferences } from '../services/notifications';
import type { OfflineNotificationPreference } from '../types/offline';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';

type PreferenceKey = keyof Omit<
  OfflineNotificationPreference,
  'id' | 'organizationId' | 'userId' | 'createdAt' | 'updatedAt' | 'syncStatus' | 'syncVersion' | 'quietHoursStart' | 'quietHoursEnd'
>;

const PREFERENCES: Array<{ key: PreferenceKey; label: string }> = [
  { key: 'taskAssigned', label: 'Tugas Ditugaskan' },
  { key: 'taskReminder', label: 'Pengingat Tugas' },
  { key: 'taskCompleted', label: 'Tugas Selesai' },
  { key: 'attendanceReminder', label: 'Pengingat Absensi' },
  { key: 'weatherAlert', label: 'Peringatan Cuaca' },
  { key: 'cropAlert', label: 'Peringatan Tanaman' },
  { key: 'systemAnnouncement', label: 'Pengumuman Sistem' },
  { key: 'syncComplete', label: 'Sinkronisasi Selesai' },
  { key: 'syncError', label: 'Kesalahan Sinkronisasi' },
  { key: 'pushEnabled', label: 'Notifikasi Push' },
  { key: 'emailEnabled', label: 'Notifikasi Email' },
];

export default function NotificationSettingsScreen() {
  const { colors } = useTheme();
  const [pref, setPref] = useState<OfflineNotificationPreference | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await notificationPreferenceRepository.getByUser('current', 'current');
      setPref(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat preferensi');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const togglePreference = (key: PreferenceKey) => {
    if (!pref) return;
    setPref((prev) => {
      if (!prev) return prev;
      return { ...prev, [key]: !prev[key] };
    });
  };

  const save = async () => {
    if (!pref) return;
    setSaving(true);
    try {
      await upsertNotificationPreferences({
        ...pref,
        id: pref.id || `pref_${Date.now()}`,
        organizationId: 'current',
        userId: 'current',
        createdAt: pref.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        syncStatus: 'synced',
        syncVersion: 0,
      });
    } catch (err) {
      Alert.alert(
        'Gagal Simpan',
        err instanceof Error ? err.message : 'Gagal menyimpan preferensi notifikasi',
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState message="Memuat preferensi..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (!pref) {
    return <EmptyState message="Tidak ada preferensi tersedia" />;
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Pengaturan Notifikasi</Text>
        <Text style={[styles.headerSubtitle, { color: colors.mutedForeground }]}>
          Atur jenis notifikasi yang ingin Anda terima
        </Text>
      </View>

      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Jenis Notifikasi</Text>
        {PREFERENCES.map((p) => (
          <TouchableOpacity
            key={p.key}
            style={styles.preferenceRow}
            onPress={() => togglePreference(p.key)}
            activeOpacity={0.7}
          >
            <Text style={[styles.preferenceLabel, { color: colors.foreground }]}>
              {p.label}
            </Text>
            <Switch
              value={pref[p.key]}
              onValueChange={() => togglePreference(p.key)}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </TouchableOpacity>
        ))}
      </Card>

      <View style={styles.buttonRow}>
        <Button
          variant="outline"
          onPress={load}
          disabled={saving}
          loading={saving}
          style={styles.button}
        >
          Muat Ulang
        </Button>
        <Button
          onPress={save}
          disabled={saving}
          loading={saving}
          style={styles.button}
        >
          Simpan
        </Button>
      </View>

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
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 14,
    marginTop: 4,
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
  preferenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  preferenceLabel: {
    fontSize: 14,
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
