import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { formatMoney } from '../../services/finance';
import type { OfflineEquipmentMaintenance } from '../../types/offline';

type MaintenanceCardProps = {
  item: OfflineEquipmentMaintenance;
  onPress?: (id: string) => void;
};

export function MaintenanceCard({ item, onPress }: MaintenanceCardProps) {
  const { colors } = useTheme();
  const typeColorMap: Record<string, string> = {
    routine: '#16a34a',
    repair: '#ef4444',
    inspection: '#3b82f6',
    oil_change: '#f59e0b',
    other: '#6b7280',
  };
  const typeColor = typeColorMap[item.maintenanceType] ?? '#6b7280';

  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <View style={styles.headerRow}>
        <View style={styles.maintenanceInfo}>
          <Text style={[styles.maintenanceType, { color: colors.foreground }]}>
            {item.maintenanceType}
          </Text>
          <Text style={[styles.equipmentName, { color: colors.mutedForeground }]}>
            {item.equipmentName ?? 'Peralatan'}
          </Text>
        </View>
        <View style={[styles.typeBadge, { backgroundColor: typeColor }]}>
          <Text style={styles.typeText}>{item.maintenanceType}</Text>
        </View>
      </View>
      <Text style={[styles.description, { color: colors.foreground }]}>
        {item.description}
      </Text>
      <View style={styles.metaRow}>
        <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
          Tanggal
        </Text>
        <Text style={[styles.metaValue, { color: colors.foreground }]}>
          {new Date(item.maintenanceDate).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </Text>
      </View>
      {item.nextDueDate && (
        <View style={styles.metaRow}>
          <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
            Jatuh Tempo
          </Text>
          <Text style={[styles.metaValue, { color: colors.foreground }]}>
            {new Date(item.nextDueDate).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </View>
      )}
      <View style={styles.metaRow}>
        <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
          Biaya
        </Text>
        <Text style={[styles.metaValue, { color: colors.foreground }]}>
          {formatMoney(item.costCents, item.currency)}
        </Text>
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
  maintenanceInfo: {
    flex: 1,
  },
  maintenanceType: {
    fontSize: 15,
    fontWeight: '700',
  },
  equipmentName: {
    fontSize: 13,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  typeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  metaLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  metaValue: {
    fontSize: 13,
  },
});
