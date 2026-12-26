import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Card } from './Card';
import { WorkerStatusBadge } from './WorkerStatusBadge';
import type { WorkerListItem } from '../../types/offline';

type WorkerCardProps = {
  item: WorkerListItem;
  onPress: (item: WorkerListItem) => void;
};

export function WorkerCard({ item, onPress }: WorkerCardProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={[styles.name, { color: colors.foreground }]}>
            {item.name}
          </Text>
          <WorkerStatusBadge status={item.status} />
        </View>
        <View style={styles.metaRow}>
          <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
            Role
          </Text>
          <Text style={[styles.metaValue, { color: colors.foreground }]}>
            {item.role}
          </Text>
        </View>
        {item.phone && (
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
              Telepon
            </Text>
            <Text style={[styles.metaValue, { color: colors.foreground }]}>
              {item.phone}
            </Text>
          </View>
        )}
        <View style={styles.syncRow}>
          <Text style={[styles.syncLabel, { color: colors.mutedForeground }]}>
            Sinkronisasi
          </Text>
          <Text style={[styles.syncValue, { color: colors.foreground }]}>
            {item.syncStatus === 'synced' ? 'Disinkronkan' : 'Tertunda'}
          </Text>
        </View>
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
  name: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metaValue: {
    fontSize: 13,
    flex: 1,
    textAlign: 'right',
  },
  syncRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  syncLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  syncValue: {
    fontSize: 12,
  },
});
