import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import type { EquipmentStatus } from '../../types/offline';

type EquipmentStatusBadgeProps = {
  status: EquipmentStatus;
  style?: any;
};

export function EquipmentStatusBadge({ status, style }: EquipmentStatusBadgeProps) {
  const colorMap: Record<EquipmentStatus, string> = {
    active: '#16a34a',
    maintenance: '#f59e0b',
    repair: '#ef4444',
    inactive: '#6b7280',
    retired: '#8b5cf6',
  };
  const labelMap: Record<EquipmentStatus, string> = {
    active: 'Aktif',
    maintenance: 'Perawatan',
    repair: 'Perbaikan',
    inactive: 'Tidak Aktif',
    retired: 'Cuti',
  };

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: colorMap[status] },
        style,
      ]}
    >
      <Text style={styles.text}>{labelMap[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
});
