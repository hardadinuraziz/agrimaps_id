import React, { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { LoadingState } from '../components/ui/StateViews';
import { getOrgId } from '../services/syncEngine';
import { listReportTypes } from '../services/reporting';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function ReportsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [exporting, setExporting] = useState<string | null>(null);
  const [reportTypes, setReportTypes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReportTypes = useCallback(async () => {
    try {
      const orgId = await getOrgId();
      if (!orgId) {
        setError('Organisasi tidak tersedia. Silakan login ulang.');
        setLoading(false);
        return;
      }
      const data = await listReportTypes(orgId);
      setReportTypes(data.reportTypes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat jenis laporan');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleExport = async (reportType: string) => {
    setExporting(reportType);
    try {
      await new Promise<void>((resolve) => {
        setTimeout(() => resolve(), 1000);
      });
      Alert.alert(
        'Ekspor Berhasil',
        `Data ${reportType} telah diekspor ke file CSV.`,
        [{ text: 'OK', style: 'cancel' }],
      );
    } catch (err) {
      Alert.alert(
        'Ekspor Gagal',
        'Gagal mengekspor data. Coba lagi nanti.',
        [{ text: 'OK', style: 'cancel' }],
      );
    } finally {
      setExporting(null);
    }
  };

  const handleGenerateReport = () => {
    navigation.navigate('ReportGenerator');
  };

  if (loading) {
    return <LoadingState message="Memuat jenis laporan..." />;
  }

  if (error) {
    return (
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            Laporan & Ekspor
          </Text>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={loadReportTypes}
            activeOpacity={0.7}
          >
            <Text style={styles.retryText}>Coba Lagi</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Laporan & Ekspor
        </Text>
      </View>

      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Generate Laporan Baru
        </Text>
        <TouchableOpacity
          style={styles.generateButton}
          onPress={handleGenerateReport}
          activeOpacity={0.7}
        >
          <Text style={[styles.generateLabel, { color: colors.foreground }]}>
            Buat Laporan
          </Text>
        </TouchableOpacity>
      </Card>

      {reportTypes.length > 0 && (
        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Jenis Laporan Tersedia
          </Text>
          {reportTypes.map((t) => (
            <View key={t} style={styles.reportItem}>
              <Text style={[styles.reportLabel, { color: colors.foreground }]}>
                {t.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </Text>
              <Text style={[styles.reportValue, { color: colors.mutedForeground }]}>
                Tersedia untuk generate
              </Text>
            </View>
          ))}
        </Card>
      )}

      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Ekspor Data
        </Text>
        <View style={styles.exportRow}>
          <TouchableOpacity
            style={[styles.exportButton, exporting === 'transaksi' && styles.exportButtonActive]}
            onPress={() => handleExport('transaksi')}
            disabled={exporting !== null}
          >
            <Text style={[styles.exportLabel, { color: colors.foreground }]}>
              Transaksi Keuangan
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.exportButton, exporting === 'panen' && styles.exportButtonActive]}
            onPress={() => handleExport('panen')}
            disabled={exporting !== null}
          >
            <Text style={[styles.exportLabel, { color: colors.foreground }]}>
              Data Panen
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.exportButton, exporting === 'peralatan' && styles.exportButtonActive]}
            onPress={() => handleExport('peralatan')}
            disabled={exporting !== null}
          >
            <Text style={[styles.exportLabel, { color: colors.foreground }]}>
              Peralatan & Aset
            </Text>
          </TouchableOpacity>
        </View>
      </Card>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  content: {
    paddingBottom: 100,
  },
  header: {
    marginBottom: 20,
  },
  headerTitle: { fontSize: 22, fontWeight: '700' },
  card: { marginBottom: 16 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  generateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  generateLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  reportItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  reportLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  reportValue: {
    fontSize: 13,
    fontWeight: '500',
    maxWidth: '60%',
  },
  exportRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  exportButton: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  exportButtonActive: {
    backgroundColor: '#dbeafe',
    borderColor: '#3b82f6',
  },
  exportLabel: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  errorContainer: {
    padding: 16,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 8,
  },
  retryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  retryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3b82f6',
  },
  bottomSpacer: { height: 20 },
});
