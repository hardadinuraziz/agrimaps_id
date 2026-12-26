import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Card } from './Card';
import { TaskStatusBadge } from './TaskBadges';
import { TaskPriorityBadge } from './TaskBadges';
import type { TaskListItem } from '../../types/offline';

type TaskCardProps = {
  item: TaskListItem;
  onPress: (item: TaskListItem) => void;
};

export function TaskCard({ item, onPress }: TaskCardProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.foreground }]}>
            {item.title}
          </Text>
          <TaskStatusBadge status={item.status} />
        </View>
        {item.description && (
          <View style={styles.descriptionSection}>
            <Text style={[styles.description, { color: colors.mutedForeground }]}>
              {item.description}
            </Text>
          </View>
        )}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
              Prioritas
            </Text>
            <TaskPriorityBadge priority={item.priority} />
          </View>
          {item.workerName && (
            <View style={styles.metaItem}>
              <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
                Pekerja
              </Text>
              <Text style={[styles.metaValue, { color: colors.foreground }]}>
                {item.workerName}
              </Text>
            </View>
          )}
          {item.dueDate && (
            <View style={styles.metaItem}>
              <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
                Jatuh Tempo
              </Text>
              <Text style={[styles.metaValue, { color: colors.foreground }]}>
                {item.dueDate}
              </Text>
            </View>
          )}
        </View>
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
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  descriptionSection: {
    marginBottom: 10,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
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
