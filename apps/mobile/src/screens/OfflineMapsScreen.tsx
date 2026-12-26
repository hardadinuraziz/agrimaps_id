import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Separator } from '../components/ui/Separator';
import { offlineMapRepository } from '../services/repositories';

type MapPackageItem = {
  id: string;
  name: string;
  regionName: string;
  boundsNorth: number;
  boundsSouth: number;
  boundsEast: number;
  boundsWest: number;
  minZoom: number;
  maxZoom: number;
  tileSize: number;
  sizeBytes: number;
  status: string;
  progress: number;
  organizationId: string;
  createdAt: string;
  updatedAt: string | null;
  downloadedAt: string | null;
};

type Props = { navigation: any };

export default function OfflineMapsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [packages, setPackages] = useState<MapPackageItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const items = await offlineMapRepository.getAll('org_1');
      setPackages(items);
      setLoading(false);
    };
    load();
  }, []);

  const statusLabel = (s: string) => {
    switch (s) {
      case 'pending': return 'Menunggu';
      case 'downloading': return 'Mengunduh';
      case 'downloaded': return 'Tersedia Offline';
      case 'failed': return 'Gagal';
      default: return s;
    }
  };

  const statusColor = (s: string) => {
    switch (s) {
      case 'downloaded': return '#16a34a';
      case 'downloading': return '#3b82f6';
      case 'failed': return '#ef4444';
      default: return '#6b7280';
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.foreground }]}>Peta Offline</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>Kelola paket peta untuk digunakan tanpa koneksi.</Text>
      <Separator style={styles.separator} />

      <TouchableOpacity
        style={[styles.addButton, { backgroundColor: colors.primary }]}
        onPress={() => navigation.navigate('AddOfflineMap')}
        activeOpacity={0.7}
      >
        <Text style={[styles.addButtonText, { color: '#ffffff' }]}>+ Tambah Paket Peta</Text>
      </TouchableOpacity>

      {packages.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Belum ada paket peta</Text>
          <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>Tambahkan paket peta untuk digunakan secara offline.</Text>
        </Card>
      ) : (
        <FlatList
          data={packages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <Text style={[styles.packageName, { color: colors.foreground }]}>{item.name}</Text>
              <Text style={[styles.packageRegion, { color: colors.mutedForeground }]}>{item.regionName}</Text>
              <Separator style={styles.packageSeparator} />
              <View style={styles.statusRow}>
                <Text style={[styles.statusLabel, { color: statusColor(item.status) }]}>
                  {statusLabel(item.status)}
                </Text>
                <Text style={[styles.progress, { color: colors.mutedForeground }]}>
                  {item.progress}%
                </Text>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity
                  style={[styles.actionButton, { borderColor: colors.primary }]}
                  onPress={() => {}}
                  activeOpacity={0.7}
                  disabled={item.status !== 'downloaded'}
                >
                  <Text style={[styles.actionText, { color: item.status === 'downloaded' ? colors.primary : '#94a3b8' }]}>
                    Muat Peta
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, { borderColor: colors.destructive }]}
                  onPress={() => offlineMapRepository.delete(item.id)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.actionText, { color: colors.destructive }]}>
                    Hapus
                  </Text>
                </TouchableOpacity>
              </View>
            </Card>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  separator: {
    marginBottom: 12,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  card: {
    marginBottom: 12,
  },
  packageName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  packageRegion: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 8,
  },
  packageSeparator: {
    marginVertical: 6,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  progress: {
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 6,
    alignItems: 'center',
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
