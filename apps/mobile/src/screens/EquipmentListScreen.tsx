import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import {
  seedDefaultEquipment,
  getEquipment,
  deleteEquipment,
  formatEquipmentStatus,
  formatEquipmentCondition,
  formatEquipmentType,
} from '../services/equipment';
import { EquipmentCard } from '../components/ui/EquipmentCard';
import type { OfflineEquipment } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function EquipmentListScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [equipment, setEquipment] = useState<OfflineEquipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await seedDefaultEquipment('current');
      const data = await getEquipment('current');
      setEquipment(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat peralatan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddEquipment = () => {
    navigation.navigate('EquipmentForm');
  };

  const handleDelete = async (id: string) => {
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Hapus Peralatan',
        'Yakin ingin menghapus peralatan ini?',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Hapus', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (confirmed) {
      try {
        await deleteEquipment(id);
        await load();
      } catch (err) {
        Alert.alert(
          'Gagal Hapus',
          err instanceof Error ? err.message : 'Gagal menghapus peralatan',
        );
      }
    }
  };

  const activeCount = equipment.filter((e) => e.status === 'active').length;
  const maintenanceCount = equipment.filter((e) => e.status === 'maintenance').length;
  const repairCount = equipment.filter((e) => e.status === 'repair').length;

  if (loading) {
    return <LoadingState message="Memuat peralatan..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Peralatan & Mesin
        </Text>
        <Button onPress={handleAddEquipment} size="sm">
          Tambah
        </Button>
      </View>

      <Card style={styles.statsCard}>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Aktif
            </Text>
            <Text style={[styles.statValue, { color: colors.primary }]}>
              {activeCount}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Perawatan
            </Text>
            <Text style={[styles.statValue, { color: '#f59e0b' }]}>
              {maintenanceCount}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Perbaikan
            </Text>
            <Text style={[styles.statValue, { color: colors.destructive }]}>
              {repairCount}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Total
            </Text>
            <Text style={[styles.statValue, { color: colors.foreground }]}>
              {equipment.length}
            </Text>
          </View>
        </View>
      </Card>

      {equipment.length === 0 ? (
        <EmptyState message="Belum ada peralatan tercatat" />
      ) : (
        equipment.map((eq) => (
          <EquipmentCard
            key={eq.id}
            item={{
              id: eq.id,
              name: eq.name,
              equipmentCode: eq.equipmentCode,
              type: eq.type,
              status: eq.status,
              conditionRating: eq.conditionRating,
              typeLabel: formatEquipmentType(eq.type),
              statusLabel: formatEquipmentStatus(eq.status),
              location: eq.location,
              assignedWorkerId: eq.assignedWorkerId,
              syncStatus: eq.syncStatus,
            }}
            onPress={() =>
              navigation.navigate('EquipmentDetail', { equipmentId: eq.id })
            }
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
  statsCard: {
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statItem: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 20,
  },
});
