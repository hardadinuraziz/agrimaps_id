import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Card } from './Card';
import type { OfflineAttendance } from '../../types/offline';

type AttendanceCardProps = {
  item: OfflineAttendance;
  workerName?: string | null;
  onPress?: (item: OfflineAttendance) => void;
};

export function AttendanceCard({
  item,
  workerName,
  onPress,
}: AttendanceCardProps) {
  const { colors } = useTheme();

  const hasCheckedIn = !!item.checkInTime;
  const hasCheckedOut = !!item.checkOutTime;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress ? () => onPress(item) : undefined}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={[styles.workerName, { color: colors.foreground }]}>
            {workerName ?? item.workerId}
          </Text>
          <View style={styles.statusChip}>
            <Text style={[
              styles.statusText,
              {
                color: hasCheckedOut
                  ? colors.primary
                  : hasCheckedIn
                    ? '#d97706'
                    : colors.mutedForeground,
              },
            ]}>
              {hasCheckedOut
                ? 'Check-out'
                : hasCheckedIn
                  ? 'Check-in'
                  : 'Belum Absensi'}
            </Text>
          </View>
        </View>
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
              Tanggal
            </Text>
            <Text style={[styles.metaValue, { color: colors.foreground }]}>
              {item.date}
            </Text>
          </View>
          {item.checkInTime && (
            <View style={styles.metaItem}>
              <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
                Check-in
              </Text>
              <Text style={[styles.metaValue, { color: colors.foreground }]}>
                {item.checkInTime}
              </Text>
            </View>
          )}
          {item.checkOutTime && (
            <View style={styles.metaItem}>
              <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
                Check-out
              </Text>
              <Text style={[styles.metaValue, { color: colors.foreground }]}>
                {item.checkOutTime}
              </Text>
            </View>
          )}
        </View>
        {item.location && (
          <View style={styles.locationRow}>
            <Text style={[styles.locationLabel, { color: colors.mutedForeground }]}>
              Lokasi
            </Text>
            <Text style={[styles.locationValue, { color: colors.foreground }]}>
              {item.location}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  content: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  workerName: {
    fontSize: 16,
    fontWeight: '700',
  },
  statusChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#f3f4f6',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  metaItem: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  metaValue: {
    fontSize: 13,
  },
  locationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  locationLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  locationValue: {
    fontSize: 13,
    flex: 1,
    textAlign: 'right',
  },
});
