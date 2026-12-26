import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import type { NotificationType } from '../../types/offline';

type NotificationTypeBadgeProps = {
  type: NotificationType;
  style?: any;
};

export function NotificationTypeBadge({ type, style }: NotificationTypeBadgeProps) {
  const colorMap: Record<NotificationType, string> = {
    task_assigned: '#16a34a',
    task_reminder: '#3b82f6',
    task_completed: '#10b981',
    attendance_reminder: '#f59e0b',
    weather_alert: '#ef4444',
    crop_alert: '#ec4899',
    system_announcement: '#6366f1',
    sync_complete: '#10b981',
    sync_error: '#ef4444',
  };

  const labelMap: Record<NotificationType, string> = {
    task_assigned: 'Tugas',
    task_reminder: 'Pengingat',
    task_completed: 'Selesai',
    attendance_reminder: 'Absensi',
    weather_alert: 'Cuaca',
    crop_alert: 'Tanaman',
    system_announcement: 'Sistem',
    sync_complete: 'Sinkronisasi',
    sync_error: 'Error',
  };

  return (
    <View style={[styles.badge, { backgroundColor: colorMap[type] }, style]}>
      <Text style={styles.text}>{labelMap[type]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  text: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
});
