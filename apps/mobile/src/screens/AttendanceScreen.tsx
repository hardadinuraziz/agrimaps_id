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
import { attendanceRepository } from '../services/repositories';
import { workerRepository } from '../services/repositories';
import type { OfflineAttendance } from '../types/offline';
import { AttendanceCard } from '../components/ui/AttendanceCard';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { Button } from '../components/ui/Button';
import { useTheme } from '../theme/ThemeProvider';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

const TODAY = new Date().toISOString().split('T')[0];

export default function AttendanceScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [attendance, setAttendance] = useState<OfflineAttendance[]>([]);
  const [workers, setWorkers] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkInLoading, setCheckInLoading] = useState(false);
  const [checkedInToday, setCheckedInToday] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [att, wrk] = await Promise.all([
        attendanceRepository.getAll(),
        workerRepository.getAll('current'),
      ]);
      setAttendance(att);
      setWorkers(wrk.map((w) => ({ id: w.id, name: w.name })));

      const todayAtt = att.find((a) => a.date === TODAY);
      setCheckedInToday(!!todayAtt?.checkInTime);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCheckIn = async () => {
    if (checkedInToday) return;
    setCheckInLoading(true);
    try {
      // Use the first available worker (in production, this would be the logged-in worker)
      const worker = workers[0];
      if (!worker) {
        Alert.alert('Tidak ada pekerja tersedia');
        setCheckInLoading(false);
        return;
      }
      await attendanceRepository.checkIn(worker.id, TODAY, undefined);
      await load();
    } catch (err) {
      Alert.alert(
        'Gagal Check-in',
        err instanceof Error ? err.message : 'Gagal melakukan check-in',
      );
    } finally {
      setCheckInLoading(false);
    }
  };

  const handleCheckOut = async () => {
    const todayAtt = attendance.find((a) => a.date === TODAY && a.checkInTime);
    if (!todayAtt) {
      Alert.alert('Belum ada check-in hari ini');
      return;
    }
    try {
      await attendanceRepository.checkOut(todayAtt.id);
      await load();
    } catch (err) {
      Alert.alert(
        'Gagal Check-out',
        err instanceof Error ? err.message : 'Gagal melakukan check-out',
      );
    }
  };

  if (loading) {
    return <LoadingState message="Memuat absensi..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  const todayAtt = attendance.find((a) => a.date === TODAY);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Absensi Harian</Text>
        <Text style={styles.headerSubtitle}>{TODAY}</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.checkInSection}>
          <TouchableOpacity
            style={[
              styles.checkInButton,
              checkedInToday && styles.checkInButtonChecked,
              checkInLoading && styles.checkInButtonLoading,
            ]}
            onPress={handleCheckIn}
            activeOpacity={0.7}
            disabled={checkedInToday || checkInLoading}
          >
            {checkInLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.checkInButtonText}>
                {checkedInToday ? 'Sudah Check-in' : 'Check-in'}
              </Text>
            )}
          </TouchableOpacity>
          {todayAtt?.checkInTime && !todayAtt.checkOutTime && (
            <TouchableOpacity
              style={styles.checkOutButton}
              onPress={handleCheckOut}
              activeOpacity={0.7}
            >
              <Text style={styles.checkOutButtonText}>Check-out</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Riwayat Absensi</Text>
        {attendance.length === 0 ? (
          <EmptyState message="Belum ada riwayat absensi" />
        ) : (
          attendance.map((a) => {
            const worker = workers.find((w) => w.id === a.workerId);
            return (
              <AttendanceCard
                key={a.id}
                item={a}
                workerName={worker?.name ?? null}
              />
            );
          })
        )}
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
  checkInSection: {
    flexDirection: 'row',
    gap: 12,
  },
  checkInButton: {
    flex: 1,
    backgroundColor: '#059669',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkInButtonChecked: {
    backgroundColor: '#6b7280',
  },
  checkInButtonLoading: {
    opacity: 0.8,
  },
  checkInButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  checkOutButton: {
    backgroundColor: '#ef4444',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 100,
  },
  checkOutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 12,
  },
  bottomSpacer: {
    height: 20,
  },
});
