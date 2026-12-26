import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorState } from '../components/ui/StateViews';
import {
  createEquipment,
  formatEquipmentType,
  formatEquipmentStatus,
  formatEquipmentCondition,
} from '../services/equipment';
import type {
  EquipmentType,
  EquipmentStatus,
  EquipmentCondition,
} from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

const EQUIPMENT_TYPES: EquipmentType[] = [
  'tractor', 'harvester', 'planter', 'sprayer', 'pump', 'truck', 'tool', 'other',
];

const EQUIPMENT_STATUSES: EquipmentStatus[] = [
  'active', 'maintenance', 'repair', 'inactive', 'retired',
];

const EQUIPMENT_CONDITIONS: EquipmentCondition[] = [
  'excellent', 'good', 'fair', 'poor',
];

export default function EquipmentFormScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [equipmentCode, setEquipmentCode] = useState('');
  const [type, setType] = useState<EquipmentType>('tractor');
  const [category, setCategory] = useState('machinery');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [purchasePriceCents, setPurchasePriceCents] = useState<string>('');
  const [currency, setCurrency] = useState('IDR');
  const [status, setStatus] = useState<EquipmentStatus>('active');
  const [conditionRating, setConditionRating] = useState<EquipmentCondition>('good');
  const [location, setLocation] = useState('');

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Masukkan nama peralatan');
      return;
    }
    if (!equipmentCode.trim()) {
      Alert.alert('Masukkan kode peralatan');
      return;
    }
    const price = purchasePriceCents ? Number(purchasePriceCents) : null;
    if (purchasePriceCents && (Number.isNaN(price ?? 0) || (price ?? 0) < 0)) {
      Alert.alert('Masukkan harga beli yang valid');
      return;
    }
    setSubmitting(true);
    try {
      await createEquipment(
        {
          name: name.trim(),
          equipmentCode: equipmentCode.trim(),
          type,
          category,
          brand: brand.trim() || null,
          model: model.trim() || null,
          serialNumber: serialNumber.trim() || null,
          purchaseDate: purchaseDate || null,
          purchasePriceCents: price,
          currency,
          status,
          conditionRating,
          location: location.trim() || null,
        },
        'current',
      );
      navigation.goBack();
    } catch (err) {
      Alert.alert(
        'Gagal Simpan',
        err instanceof Error ? err.message : 'Gagal menyimpan peralatan',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (error) {
    return <ErrorState message={error} onRetry={() => {}} />;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            Tambah Peralatan
          </Text>
        </View>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Nama Peralatan
          </Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            onChangeText={setName}
            value={name}
            placeholder="Contoh: Traktor Utama"
          />
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Kode Peralatan
          </Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            onChangeText={setEquipmentCode}
            value={equipmentCode}
            placeholder="Contoh: TRC-001"
          />
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Tipe
          </Text>
          <View style={styles.typeGrid}>
            {EQUIPMENT_TYPES.map((t) => (
              <TouchableOpacity
                key={t}
                style={[styles.typeButton, type === t && styles.typeButtonActive]}
                onPress={() => setType(t)}
                activeOpacity={0.7}
              >
                <Text style={[styles.typeButtonText, { color: type === t ? '#fff' : colors.foreground }]}>
                  {formatEquipmentType(t)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Kategori
          </Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            onChangeText={setCategory}
            value={category}
            placeholder="Contoh: Mesin Pertanian"
          />
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Merek & Model
          </Text>
          <View style={styles.twoColumn}>
            <View style={styles.column}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                Merek
              </Text>
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                onChangeText={setBrand}
                value={brand}
                placeholder="John Deere"
              />
            </View>
            <View style={styles.column}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                Model
              </Text>
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                onChangeText={setModel}
                value={model}
                placeholder="5075E"
              />
            </View>
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Nomor Seri & Tanggal Beli
          </Text>
          <View style={styles.twoColumn}>
            <View style={styles.column}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                Nomor Seri
              </Text>
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                onChangeText={setSerialNumber}
                value={serialNumber}
              />
            </View>
            <View style={styles.column}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                Tanggal Beli
              </Text>
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                onChangeText={setPurchaseDate}
                value={purchaseDate}
                placeholder="YYYY-MM-DD"
              />
            </View>
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Harga Beli & Mata Uang
          </Text>
          <View style={styles.twoColumn}>
            <View style={styles.column}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                Harga Beli
              </Text>
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                onChangeText={setPurchasePriceCents}
                value={purchasePriceCents}
                keyboardType="numeric"
                placeholder="0"
              />
            </View>
            <View style={styles.column}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                Mata Uang
              </Text>
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                onChangeText={setCurrency}
                value={currency}
              />
            </View>
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Status & Kondisi
          </Text>
          <View style={styles.twoColumn}>
            <View style={styles.column}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                Status
              </Text>
              <View style={styles.statusRow}>
                {EQUIPMENT_STATUSES.map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.statusButton, status === s && styles.statusButtonActive]}
                    onPress={() => setStatus(s)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.statusButtonText, { color: status === s ? '#fff' : colors.foreground }]}>
                      {formatEquipmentStatus(s)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={styles.column}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                Kondisi
              </Text>
              <View style={styles.statusRow}>
                {EQUIPMENT_CONDITIONS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.statusButton, conditionRating === c && styles.statusButtonActive]}
                    onPress={() => setConditionRating(c)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.statusButtonText, { color: conditionRating === c ? '#fff' : colors.foreground }]}>
                      {formatEquipmentCondition(c)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Lokasi
          </Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            onChangeText={setLocation}
            value={location}
            placeholder="Contoh: Gudang A, Lapangan Barat"
          />
        </Card>

        <View style={styles.buttonRow}>
          <Button
            variant="outline"
            onPress={() => navigation.goBack()}
            disabled={submitting}
            style={styles.button}
          >
            Batal
          </Button>
          <Button
            onPress={handleSubmit}
            disabled={submitting || !name.trim() || !equipmentCode.trim()}
            loading={submitting}
            style={styles.button}
          >
            Simpan
          </Button>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </KeyboardAvoidingView>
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
  card: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    color: '#0f172a',
  },
  input: {
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 48,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    color: '#64748b',
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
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
  twoColumn: {
    flexDirection: 'row',
    gap: 12,
  },
  column: {
    flex: 1,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  statusButton: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  statusButtonActive: {
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  statusButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  button: {
    flex: 1,
  },
  bottomSpacer: {
    height: 20,
  },
});
