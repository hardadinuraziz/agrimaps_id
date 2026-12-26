import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { workerRepository } from '../services/repositories';
import { taskRepository } from '../services/repositories';
import { attendanceRepository } from '../services/repositories';
import type { OfflineWorker, OfflineTask, OfflineAttendance } from '../types/offline';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { WorkerStatusBadge } from '../components/ui/WorkerStatusBadge';
import { TaskStatusBadge } from '../components/ui/TaskBadges';
import { useTheme } from '../theme/ThemeProvider';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

const TODAY = new Date().toISOString().split('T')[0];

export default function WorkforceDashboardScreen({
  navigation,
}: Props) {
  const { colors } = useTheme();
  const [workers, setWorkers] = useState<OfflineWorker[]>([]);
  const [tasks, setTasks] = useState<OfflineTask[]>([]);
  const [attendance, setAttendance] = useState<OfflineAttendance[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [wrk, tsk, att] = await Promise.all([
        workerRepository.getAll('current'),
        taskRepository.getAll(),
        attendanceRepository.getAll(),
      ]);
      setWorkers(wrk);
      setTasks(tsk);
      setAttendance(att);
    } catch {
      // Ignore errors on dashboard load
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activeWorkers = workers.filter((w) => w.status === 'active').length;
  const pendingTasks = tasks.filter((t) => t.status === 'pending').length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const checkedInToday = attendance.filter(
    (a) => a.date === TODAY && a.checkInTime,
  ).length;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Dashboard Tenaga Kerja</Text>
        <Text style={styles.headerSubtitle}>
          Ringkasan pekerja, tugas, dan absensi
        </Text>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Pekerja Aktif</Text>
          <Text style={styles.statValue}>{activeWorkers}</Text>
          <Text style={styles.statSubtitle}>{workers.length} total</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Tugas Tertunda</Text>
          <Text style={styles.statValue}>{pendingTasks}</Text>
          <Text style={styles.statSubtitle}>{completedTasks} selesai</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Check-in Hari Ini</Text>
          <Text style={styles.statValue}>{checkedInToday}</Text>
          <Text style={styles.statSubtitle}>{TODAY}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tugas Terbaru</Text>
        {tasks.slice(0, 5).map((t) => (
          <Card key={t.id} style={styles.card}>
            <View style={styles.taskRow}>
              <Text style={[styles.taskTitle, { color: colors.foreground }]}>
                {t.title}
              </Text>
              <TaskStatusBadge status={t.status} />
            </View>
            <View style={styles.taskMeta}>
              <Text style={[styles.taskMetaText, { color: colors.mutedForeground }]}>
                Prioritas: {t.priority}
              </Text>
              {t.dueDate && (
                <Text style={[styles.taskMetaText, { color: colors.mutedForeground }]}>
                  Jatuh tempo: {t.dueDate}
                </Text>
              )}
            </View>
          </Card>
        ))}
        {tasks.length === 0 && (
          <Text style={styles.emptyText}>Belum ada tugas</Text>
        )}
        <TouchableOpacity
          style={styles.viewAllButton}
          onPress={() => navigation.navigate('TasksList')}
          activeOpacity={0.7}
        >
          <Text style={styles.viewAllButtonText}>Lihat Semua Tugas</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Pekerja</Text>
        {workers.slice(0, 5).map((w) => (
          <Card key={w.id} style={styles.card}>
            <View style={styles.workerRow}>
              <Text style={[styles.workerName, { color: colors.foreground }]}>
                {w.name}
              </Text>
              <WorkerStatusBadge status={w.status} />
            </View>
            <View style={styles.workerMeta}>
              <Text style={[styles.workerMetaText, { color: colors.mutedForeground }]}>
                {w.role}
              </Text>
              {w.phone && (
                <Text style={[styles.workerMetaText, { color: colors.mutedForeground }]}>
                  {w.phone}
                </Text>
              )}
            </View>
          </Card>
        ))}
        {workers.length === 0 && (
          <Text style={styles.emptyText}>Belum ada pekerja</Text>
        )}
        <TouchableOpacity
          style={styles.viewAllButton}
          onPress={() => navigation.navigate('WorkersList')}
          activeOpacity={0.7}
        >
          <Text style={styles.viewAllButtonText}>Lihat Semua Pekerja</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Absensi Hari Ini</Text>
        <View style={styles.attendanceRow}>
          <Text style={styles.attendanceLabel}>Check-in</Text>
          <Text style={styles.attendanceValue}>{checkedInToday}</Text>
        </View>
        <View style={styles.attendanceRow}>
          <Text style={styles.attendanceLabel}>Belum Check-in</Text>
          <Text style={styles.attendanceValue}>
            {activeWorkers - checkedInToday}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.viewAllButton}
          onPress={() => navigation.navigate('Attendance')}
          activeOpacity={0.7}
        >
          <Text style={styles.viewAllButtonText}>Kelola Absensi</Text>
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
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 4,
  },
  statSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  taskRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  taskMeta: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  taskMetaText: {
    fontSize: 12,
  },
  workerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  workerName: {
    fontSize: 14,
    fontWeight: '600',
  },
  workerMeta: {
    marginTop: 4,
  },
  workerMetaText: {
    fontSize: 12,
    color: '#64748b',
  },
  attendanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  attendanceLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  attendanceValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  viewAllButton: {
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  viewAllButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
  },
  emptyText: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    padding: 16,
  },
  bottomSpacer: {
    height: 20,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
