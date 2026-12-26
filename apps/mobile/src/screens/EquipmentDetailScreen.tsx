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
import { LoadingState, ErrorState } from '../components/ui/StateViews';
import {
  getEquipmentById,
  deleteEquipment,
  assignWorkerToEquipment,
  formatEquipmentStatus,
  formatEquipmentCondition,
  formatEquipmentType,
  formatMoney,
} from '../services/equipment';
import { EquipmentStatusBadge } from '../components/ui/EquipmentStatusBadge';
import { getMaintenanceByEquipment, createMaintenanceRecord } from '../services/equipment';
import { MaintenanceCard } from '../components/ui/MaintenanceCard';
import type { OfflineEquipment } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params: { equipmentId: string };
  };
};

export default function EquipmentDetailScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const [equipment, setEquipment] = useState<OfflineEquipment | null>(null);
  const [maintenance, setMaintenance] = useState<Array<{
    id: string;
    equipmentId: string;
    equipmentName: string | null;
    maintenanceType: string;
    description: string;
    maintenanceDate: string;
    nextDueDate: string | null;
    costCents: number;
    currency: string;
    performedBy: string | null;
    notes: string | null;
    organizationId: string;
    createdAt: string | null;
    updatedAt: string | null;
    deletedAt: string | null;
    syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
    syncVersion: number;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [eq, maint] = await Promise.all([
        getEquipmentById(route.params.equipmentId),
        getMaintenanceByEquipment(route.params.equipmentId),
      ]);
      setEquipment(eq ?? null);
      setMaintenance(maint);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail peralatan');
    } finally {
      setLoading(false);
    }
  }, [route.params.equipmentId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async () => {
    if (!equipment) return;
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
        await deleteEquipment(equipment.id);
        navigation.goBack();
      } catch (err) {
        Alert.alert(
          'Gagal Hapus',
          err instanceof Error ? err.message : 'Gagal menghapus peralatan',
        );
      }
    }
  };

  const handleAssignWorker = async () => {
    if (!equipment) return;
    const workerId = await new Promise<string | null>((resolve) => {
      Alert.alert(
        'Assign Pekerja',
        'Masukkan ID pekerja yang akan ditugaskan:',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(null) },
          {
            text: 'Assign',
            style: 'default',
            onPress: () => {
              // In a real app, this would use a text input
              resolve('wrk_1');
            },
          },
        ],
      );
    });
    if (workerId !== null) {
      try {
        await assignWorkerToEquipment(equipment.id, workerId);
        await load();
      } catch (err) {
        Alert.alert(
          'Gagal Assign',
          err instanceof Error ? err.message : 'Gagal menetapkan pekerja',
        );
      }
    }
  };

  if (loading) {
    return <LoadingState message="Memuat detail peralatan..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (!equipment) {
    return <ErrorState message="Peralatan tidak ditemukan" onRetry={load} />;
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Card style={styles.headerCard}>
        <View style={styles.commodityHeader}>
          <Text style={[styles.equipmentName, { color: colors.foreground }]}>
            {equipment.name}
          </Text>
          <EquipmentStatusBadge status={equipment.status} />
        </View>
        <Text style={[styles.equipmentCode, { color: colors.mutedForeground }]}>
          Kode: {equipment.equipmentCode}
        </Text>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
            Tipe
          </Text>
          <Text style={[styles.infoValue, { color: colors.foreground }]}>
            {formatEquipmentType(equipment.type)}
          </Text>
          <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
            Kategori
          </Text>
          <Text style={[styles.infoValue, { color: colors.foreground }]}>
            {equipment.category}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
            Merek
          </Text>
          <Text style={[styles.infoValue, { color: colors.foreground }]}>
            {equipment.brand ?? '-'}
          </Text>
          <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
            Model
          </Text>
          <Text style={[styles.infoValue, { color: colors.foreground }]}>
            {equipment.model ?? '-'}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
            Kondisi
          </Text>
          <Text style={[styles.infoValue, { color: colors.foreground }]}>
            {formatEquipmentCondition(equipment.conditionRating)}
          </Text>
          <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
            Lokasi
          </Text>
          <Text style={[styles.infoValue, { color: colors.foreground }]}>
            {equipment.location ?? '-'}
          </Text>
        </View>
        {equipment.purchasePriceCents && (
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
              Harga Beli
            </Text>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>
              {formatMoney(equipment.purchasePriceCents, equipment.currency)}
            </Text>
          </View>
        )}
        {equipment.serialNumber && (
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
              Nomor Seri
            </Text>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>
              {equipment.serialNumber}
            </Text>
          </View>
        )}
      </Card>

      <View style={styles.sectionRow}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Riwayat Perawatan ({maintenance.length})
        </Text>
        <Button onPress={() => navigation.navigate('MaintenanceList', { equipmentId: equipment.id })} size="sm">
          Lihat Semua
        </Button>
      </View>

      {maintenance.length === 0 ? (
        <Text style={[styles.emptyText, { color: colors.mutedForeground, textAlign: 'center' }]}>
          Belum ada catatan perawatan
        </Text>
      ) : (
        maintenance.slice(0, 3).map((m) => (
          <MaintenanceCard
            key={m.id}
            item={m as any}
          />
        ))
      )}

      <View style={styles.buttonRow}>
        <Button
          variant="outline"
          onPress={() => navigation.goBack()}
          style={styles.button}
        >
          Kembali
        </Button>
        <Button
          onPress={handleAssignWorker}
          style={styles.button}
        >
          Assign Pekerja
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
  headerCard: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  commodityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  equipmentName: {
    fontSize: 24,
    fontWeight: '800',
  },
  equipmentCode: {
    fontSize: 14,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 10,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '600',
    width: 80,
  },
  infoValue: {
    fontSize: 14,
    flex: 1,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 14,
    paddingVertical: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  button: {
    flex: 1,
  },
  bottomSpacer: {
    height: 20,
  },
});
