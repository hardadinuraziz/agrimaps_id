import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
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
  getMaintenanceByEquipment,
  createMaintenanceRecord,
  formatMoney,
} from '../services/equipment';
import { MaintenanceCard } from '../components/ui/MaintenanceCard';
import type { OfflineEquipmentMaintenance } from '../types/offline';

const MAINTENANCE_TYPE_LABELS: Array<{ value: 'routine' | 'repair' | 'inspection' | 'oil_change' | 'other'; label: string }> = [
  { value: 'routine', label: 'Rutin' },
  { value: 'repair', label: 'Perbaikan' },
  { value: 'inspection', label: 'Inspeksi' },
  { value: 'oil_change', label: 'Ganti Oli' },
  { value: 'other', label: 'Lainnya' },
];

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params: { equipmentId: string };
  };
};

export default function MaintenanceListScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const [maintenance, setMaintenance] = useState<OfflineEquipmentMaintenance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [maintenanceType, setMaintenanceType] = useState<'routine' | 'repair' | 'inspection' | 'oil_change' | 'other'>('routine');
  const [maintenanceDate, setMaintenanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [costCents, setCostCents] = useState<string>('');
  const [currency, setCurrency] = useState('IDR');
  const [performedBy, setPerformedBy] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMaintenanceByEquipment(route.params.equipmentId);
      setMaintenance(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat catatan perawatan');
    } finally {
      setLoading(false);
    }
  }, [route.params.equipmentId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateMaintenance = async () => {
    if (!description.trim()) {
      Alert.alert('Masukkan deskripsi perawatan');
      return;
    }
    const cost = costCents ? Number(costCents) : 0;
    if (costCents && (isNaN(cost) || cost < 0)) {
      Alert.alert('Masukkan biaya yang valid');
      return;
    }
    setSubmitting(true);
    try {
      await createMaintenanceRecord(
        {
          equipmentId: route.params.equipmentId,
          maintenanceType: maintenanceType,
          description: description.trim(),
          maintenanceDate,
          costCents: cost,
          currency,
          performedBy: performedBy.trim() || null,
          notes: notes.trim() || null,
        },
        'current',
      );
      setDescription('');
      setCostCents('');
      setPerformedBy('');
      setNotes('');
      await load();
    } catch (err) {
      Alert.alert(
        'Gagal Simpan',
        err instanceof Error ? err.message : 'Gagal menyimpan catatan perawatan',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState message="Memuat catatan perawatan..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  const totalCost = maintenance.reduce((sum, m) => sum + m.costCents, 0);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Catatan Perawatan
        </Text>
      </View>

      <Card style={styles.statsCard}>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
            Total Catatan
          </Text>
          <Text style={[styles.statValue, { color: colors.foreground }]}>
            {maintenance.length}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
            Total Biaya
          </Text>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {formatMoney(totalCost, 'IDR')}
          </Text>
        </View>
      </Card>

      {maintenance.length === 0 ? (
        <EmptyState message="Belum ada catatan perawatan" />
      ) : (
        maintenance.map((m) => (
          <MaintenanceCard key={m.id} item={m} />
        ))
      )}

      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Tambah Catatan Perawatan
        </Text>
        <View style={styles.inputRow}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
            Tipe Perawatan
          </Text>
          <View style={styles.typeRow}>
            {MAINTENANCE_TYPE_LABELS.map(({ value, label }) => (
              <TouchableOpacity
                key={value}
                style={[styles.typeButton, maintenanceType === value && styles.typeButtonActive]}
                onPress={() => setMaintenanceType(value)}
                activeOpacity={0.7}
              >
                <Text style={[styles.typeButtonText, { color: maintenanceType === value ? '#fff' : colors.foreground }]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
          Deskripsi
        </Text>
        <TextInput
          style={[styles.input, { color: colors.foreground }]}
          onChangeText={setDescription}
          value={description}
          placeholder="Contoh: Ganti oli mesin"
        />
        <View style={styles.twoColumn}>
          <View style={styles.column}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
              Tanggal Perawatan
            </Text>
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              onChangeText={setMaintenanceDate}
              value={maintenanceDate}
            />
          </View>
          <View style={styles.column}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
              Biaya (Rp)
            </Text>
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              onChangeText={setCostCents}
              value={costCents}
              keyboardType="numeric"
            />
          </View>
        </View>
        <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
          Dilakukan Oleh
        </Text>
        <TextInput
          style={[styles.input, { color: colors.foreground }]}
          onChangeText={setPerformedBy}
          value={performedBy}
          placeholder="Nama petugas"
        />
        <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
          Catatan
        </Text>
        <TextInput
          style={[styles.input, { color: colors.foreground }, { minHeight: 80 }]}
          onChangeText={setNotes}
          value={notes}
          placeholder="Catatan tambahan..."
        />
        <Button
          onPress={handleCreateMaintenance}
          disabled={submitting || !description.trim()}
          loading={submitting}
          style={styles.createButton}
        >
          Simpan Catatan
        </Button>
      </Card>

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
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  statsCard: {
    marginBottom: 16,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  statLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
    color: '#0f172a',
  },
  inputRow: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    color: '#64748b',
  },
  input: {
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 48,
  },
  twoColumn: {
    flexDirection: 'row',
    gap: 12,
  },
  column: {
    flex: 1,
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  typeButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  typeButtonActive: {
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  typeButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  createButton: {
    marginTop: 12,
  },
  bottomSpacer: {
    height: 20,
  },
});
