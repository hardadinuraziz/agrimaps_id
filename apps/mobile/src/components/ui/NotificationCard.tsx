import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import type { OfflineNotification, NotificationListItem } from '../../types/offline';
import { NotificationTypeBadge } from './NotificationTypeBadge';

type NotificationCardProps = {
  item: OfflineNotification | NotificationListItem;
  onPress?: (id: string) => void;
  onMarkRead?: (id: string) => void;
  loading?: boolean;
};

export function NotificationCard({
  item,
  onPress,
  onMarkRead,
  loading = false,
}: NotificationCardProps) {
  const { colors } = useTheme();
  const isRead = !!item.readAt;
  const handlePress = () => {
    if (onPress) onPress(item.id);
    if (onMarkRead && !isRead) onMarkRead(item.id);
  };

  return (
    <TouchableOpacity
      style={[
        styles.card,
        !isRead && styles.unreadBorder,
        { backgroundColor: colors.card },
        loading && styles.loadingOpacity,
      ]}
      onPress={handlePress}
      activeOpacity={0.7}
      disabled={loading}
    >
      <View style={styles.row}>
        <NotificationTypeBadge type={item.type} />
        {loading && (
          <ActivityIndicator size="small" color={colors.primary} style={styles.spinner} />
        )}
        {!isRead && <View style={styles.dot} />}
      </View>
      <Text style={[styles.title, { color: colors.foreground }]}>{item.title}</Text>
      <Text style={[styles.body, { color: colors.mutedForeground }]}>{item.body}</Text>
      <View style={styles.meta}>
        <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
          {item.priority.charAt(0).toUpperCase() + item.priority.slice(1)}
        </Text>
        {item.createdAt && (
          <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
            {new Date(item.createdAt).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
            })}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'column',
  },
  unreadBorder: {
    borderColor: '#16a34a',
    borderWidth: 2,
    backgroundColor: '#f0fdf4',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  spinner: {
    marginLeft: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#16a34a',
    marginLeft: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  meta: {
    flexDirection: 'row',
    gap: 12,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  loadingOpacity: {
    opacity: 0.6,
  },
});
