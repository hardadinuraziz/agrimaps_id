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
import { markNotificationAsRead } from '../services/notifications';
import type { OfflineNotification } from '../types/offline';
import { NotificationTypeBadge } from '../components/ui/NotificationTypeBadge';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorState } from '../components/ui/StateViews';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params: { notificationId: string };
  };
};

export default function NotificationDetailScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const [notification, setNotification] = useState<OfflineNotification | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await notificationRepository.getById(route.params.notificationId);
      setNotification(data);
      if (data && !data.readAt) {
        await markNotificationAsRead(data.id);
        setNotification({ ...data, readAt: new Date().toISOString() });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat notifikasi');
    } finally {
      setLoading(false);
    }
  }, [route.params.notificationId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async () => {
    if (!notification) return;
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Hapus Notifikasi',
        'Yakin ingin menghapus notifikasi ini?',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Hapus', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (confirmed) {
      try {
        await notificationRepository.softDelete(notification.id);
        navigation.goBack();
      } catch (err) {
        Alert.alert(
          'Gagal Hapus',
          err instanceof Error ? err.message : 'Gagal menghapus notifikasi',
        );
      }
    }
  };

  if (loading) {
    return <LoadingState message="Memuat notifikasi..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (!notification) {
    return <ErrorState message="Notifikasi tidak ditemukan" onRetry={load} />;
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <NotificationTypeBadge type={notification.type} />
          {!notification.readAt && <View style={styles.dot} />}
        </View>
        <Text style={[styles.title, { color: colors.foreground }]}>{notification.title}</Text>
        <Text style={[styles.body, { color: colors.mutedForeground }]}>{notification.body}</Text>
        <View style={styles.metaRow}>
          <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Prioritas</Text>
          <Text style={[styles.metaValue, { color: colors.foreground }]}>{notification.priority.charAt(0).toUpperCase() + notification.priority.slice(1)}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Tipe</Text>
          <Text style={[styles.metaValue, { color: colors.foreground }]}>{notification.type}</Text>
        </View>
        {notification.createdAt && (
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Dibuat</Text>
            <Text style={[styles.metaValue, { color: colors.foreground }]}>{new Date(notification.createdAt).toLocaleString('id-ID')}</Text>
          </View>
        )}
        {notification.readAt && (
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Dibaca pada</Text>
            <Text style={[styles.metaValue, { color: colors.foreground }]}>{new Date(notification.readAt).toLocaleString('id-ID')}</Text>
          </View>
        )}
      </View>

      <View style={styles.buttonRow}>
        <Button
          variant="outline"
          onPress={() => navigation.goBack()}
          style={styles.button}
        >
          Kembali
        </Button>
        <Button
          variant="destructive"
          onPress={handleDelete}
          style={styles.button}
        >
          Hapus
        </Button>
      </View>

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
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#16a34a',
    marginLeft: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  metaLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  metaValue: {
    fontSize: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
  },
  bottomSpacer: {
    height: 20,
  },
});
