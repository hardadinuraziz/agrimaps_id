import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { notificationRepository } from '../services/repositories';
import { getUnreadCount, markAllNotificationsRead, deleteNotification } from '../services/notifications';
import type { OfflineNotification } from '../types/offline';
import { NotificationCard } from '../components/ui/NotificationCard';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { Button } from '../components/ui/Button';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function NotificationListScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [notifications, setNotifications] = useState<OfflineNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await notificationRepository.getAll('current');
      setNotifications(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat notifikasi');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead('current');
      await load();
    } catch (err) {
      Alert.alert(
        'Gagal Tandai Semua',
        err instanceof Error ? err.message : 'Gagal menandai semua sebagai dibaca',
      );
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteNotification(id);
      await load();
    } catch (err) {
      Alert.alert(
        'Gagal Hapus',
        err instanceof Error ? err.message : 'Gagal menghapus notifikasi',
      );
    }
  };

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  if (loading) {
    return <LoadingState message="Memuat notifikasi..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Notifikasi</Text>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={handleMarkAllRead} activeOpacity={0.7}>
            <Text style={[styles.markAllRead, { color: colors.primary }]}>
              Tandai semua dibaca ({unreadCount})
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {notifications.length === 0 ? (
        <EmptyState message="Belum ada notifikasi" />
      ) : (
        notifications.map((n) => (
          <NotificationCard
            key={n.id}
            item={n}
            onPress={(id) => navigation.navigate('NotificationDetail', { notificationId: id })}
            onMarkRead={(id) => {
              notificationRepository.markAsRead(id);
              setNotifications((prev) =>
                prev.map((item) =>
                  item.id === id ? { ...item, readAt: new Date().toISOString() } : item,
                ),
              );
            }}
          />
        ))
      )}

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  markAllRead: {
    fontSize: 14,
    fontWeight: '600',
  },
  bottomSpacer: {
    height: 20,
  },
});
