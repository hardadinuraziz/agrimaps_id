import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import {
  createPaymentMethod,
  getPaymentMethodById,
  getPaymentMethods,
  updatePaymentMethod,
  setDefaultPaymentMethod,
  deletePaymentMethod,
} from '../services/billing';
import { getOrgId } from '../services/syncEngine';
import type { OfflinePaymentMethod, PaymentMethodFormInput } from '../types/offline';
import { PAYMENT_METHOD_TYPE_LABEL } from '../types/offline';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params: { paymentMethodId?: string };
  };
};

const PAYMENT_TYPES: Array<{
  value: OfflinePaymentMethod['type'];
  label: string;
}> = [
  { value: 'bank_transfer', label: 'Transfer Bank' },
  { value: 'credit_card', label: 'Kartu Kredit' },
  { value: 'e_wallet', label: 'Dompet Digital' },
  { value: 'virtual_account', label: 'Virtual Account' },
];

export default function PaymentMethodFormScreen({
  navigation,
  route,
}: Props) {
  const { paymentMethodId } = route.params;
  const { colors } = useTheme();
  const [mode, setMode] = useState<'add' | 'edit'>('add');
  const [paymentMethod, setPaymentMethod] = useState<OfflinePaymentMethod | null>(null);
  const [type, setType] = useState<OfflinePaymentMethod['type']>('bank_transfer');
  const [provider, setProvider] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!paymentMethodId) {
      setMode('add');
      setLoading(false);
      return;
    }
    setMode('edit');
    try {
      const pm = await getPaymentMethodById(paymentMethodId);
      if (pm) {
        setPaymentMethod(pm);
        setType(pm.type);
        setProvider(pm.provider);
        setAccountNumber(pm.accountNumber ?? '');
        setAccountName(pm.accountName ?? '');
        setIsDefault(pm.isDefault);
        setIsActive(pm.isActive);
      } else {
        setError('Metode pembayaran tidak ditemukan');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat metode pembayaran');
    } finally {
      setLoading(false);
    }
  }, [paymentMethodId]);

  useEffect(() => {
    load();
  }, [load]);

  const save = useCallback(async () => {
    setSaving(true);
    setError(null);
    try {
      const orgId = await getOrgId();
      if (!orgId) {
        setError('Organisasi tidak tersedia. Silakan login ulang.');
        setSaving(false);
        return;
      }

      const input: PaymentMethodFormInput = {
        type,
        provider,
        accountNumber: accountNumber || undefined,
        accountName: accountName || undefined,
        isDefault,
        isActive,
      };

      if (mode === 'add') {
        await createPaymentMethod(input, orgId);
      } else if (paymentMethodId) {
        await updatePaymentMethod(paymentMethodId, input, orgId);
      }

      if (isDefault && mode === 'add') {
        // After creating, we need the new ID to set default. Fetch latest.
        const methods = await getPaymentMethods(orgId);
        const latest = methods[methods.length - 1];
        if (latest) {
          await setDefaultPaymentMethod(latest.id, orgId);
        }
      } else if (isDefault && paymentMethodId) {
        await setDefaultPaymentMethod(paymentMethodId, orgId);
      }

      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan metode pembayaran');
    } finally {
      setSaving(false);
    }
  }, [mode, type, provider, accountNumber, accountName, isDefault, isActive, paymentMethodId, navigation]);

  const handleSetDefault = async () => {
    if (!paymentMethodId) return;
    try {
      await setDefaultPaymentMethod(paymentMethodId, await getOrgId() ?? '');
      setIsDefault(true);
      Alert.alert('Metode Default', 'Metode pembayaran ini telah diatur sebagai default.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menetapkan default');
    }
  };

  const handleDelete = async () => {
    if (!paymentMethodId) return;
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        'Hapus Metode Pembayaran',
        'Apakah Anda yakin ingin menghapus metode pembayaran ini?',
        [
          { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Hapus', style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });
    if (!confirmed) return;
    try {
      await deletePaymentMethod(paymentMethodId);
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus metode pembayaran');
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {mode === 'add' ? 'Tambah Metode Pembayaran' : 'Edit Metode Pembayaran'}
        </Text>
        <Text style={styles.headerSubtitle}>
          Isi detail metode pembayaran
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Detail Metode Pembayaran</Text>
        <View style={styles.typeSelector}>
          <Text style={styles.typeLabel}>Tipe</Text>
          {PAYMENT_TYPES.map((t) => (
            <TouchableOpacity
              key={t.value}
              style={[
                styles.typeButton,
                type === t.value
                  ? { backgroundColor: colors.primary, borderColor: colors.primary }
                  : { backgroundColor: '#fff', borderColor: colors.border },
              ]}
              onPress={() => setType(t.value)}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.typeLabelText,
                type === t.value ? { color: '#fff' } : { color: colors.foreground },
              ]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Input
          value={provider}
          onChangeText={setProvider}
          placeholder="Contoh: BCA, OVO, GoPay"
          label="Penyedia"
        />
        <Input
          value={accountNumber}
          onChangeText={setAccountNumber}
          placeholder="Nomor rekening / rekening virtual"
          label="Nomor Rekening"
          keyboardType="phone-pad"
        />
        <Input
          value={accountName}
          onChangeText={setAccountName}
          placeholder="Nama pemilik rekening"
          label="Nama Akun"
        />
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[styles.toggleButton, isDefault && styles.toggleActive]}
            onPress={() => setIsDefault(!isDefault)}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.toggleText,
              isDefault && { color: '#fff' },
            ]}>
              {isDefault ? 'Default: Ya' : 'Default: Tidak'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleButton, isActive && styles.toggleActive]}
            onPress={() => setIsActive(!isActive)}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.toggleText,
              isActive && { color: '#fff' },
            ]}>
              {isActive ? 'Aktif: Ya' : 'Aktif: Tidak'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {mode === 'edit' && paymentMethod && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.setDefaultButton]}
            onPress={handleSetDefault}
            activeOpacity={0.7}
            disabled={isDefault}
          >
            <Text style={styles.actionButtonText}>
              {isDefault ? 'Sudah Default' : 'Setel sebagai Default'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={handleDelete}
            activeOpacity={0.7}
          >
            <Text style={styles.actionButtonText}>Hapus</Text>
          </TouchableOpacity>
        </View>
      )}

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <Button
        onPress={save}
        disabled={saving || !provider}
        loading={saving}
        style={styles.saveButton}
      >
        {saving ? 'Menyimpan...' : mode === 'add' ? 'Tambah Metode' : 'Simpan Perubahan'}
      </Button>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  content: {
    padding: 16,
    paddingBottom: 100,
  },
  header: {
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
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
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 12,
  },
  typeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  typeLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 8,
  },
  typeButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 90,
  },
  typeLabelText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#fff',
    borderColor: '#e2e8f0',
  },
  toggleActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setDefaultButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  deleteButton: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  errorContainer: {
    padding: 8,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    marginTop: 8,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 13,
    textAlign: 'center',
  },
  saveButton: {
    marginTop: 16,
  },
  bottomSpacer: {
    height: 20,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
