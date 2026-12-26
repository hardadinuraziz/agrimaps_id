import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { formatMoney } from '../../services/finance';
import type { EquipmentListItem } from '../../types/offline';

type EquipmentCardProps = {
  item: EquipmentListItem;
  onPress?: (id: string) => void;
};

export function EquipmentCard({ item, onPress }: EquipmentCardProps) {
  const { colors } = useTheme();
  const colorMap: Record<string, string> = {
    active: '#16a34a',
    maintenance: '#f59e0b',
    repair: '#ef4444',
    inactive: '#6b7280',
    retired: '#8b5cf6',
  };
  const statusColor = colorMap[item.status] ?? '#6b7280';

  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <View style={styles.headerRow}>
        <View style={styles.equipmentInfo}>
          <Text style={[styles.equipmentName, { color: colors.foreground }]}>
            {item.name}
          </Text>
          <Text style={[styles.equipmentCode, { color: colors.mutedForeground }]}>
            {item.equipmentCode}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
          <Text style={styles.statusText}>{item.statusLabel}</Text>
        </View>
      </View>
      <View style={styles.typeRow}>
        <Text style={[styles.typeLabel, { color: colors.mutedForeground }]}>
          {item.typeLabel}
        </Text>
        <Text style={[styles.conditionLabel, { color: colors.mutedForeground }]}>
          Kondisi: {item.conditionRating}
        </Text>
      </View>
      <View style={styles.metaRow}>
        {item.location && (
          <Text style={[styles.meta, { color: colors.mutedForeground }]}>
            Lokasi: {item.location}
          </Text>
        )}
        {item.syncStatus !== 'synced' && (
          <Text style={[styles.meta, { color: '#f59e0b' }]}>
            {item.syncStatus === 'pending' ? 'Tertunda' : 'Sinkronisasi'}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  equipmentInfo: {
    flex: 1,
  },
  equipmentName: {
    fontSize: 17,
    fontWeight: '700',
  },
  equipmentCode: {
    fontSize: 13,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  statusText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  typeRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  typeLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  conditionLabel: {
    fontSize: 13,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 8,
  },
  meta: {
    fontSize: 12,
  },
});
