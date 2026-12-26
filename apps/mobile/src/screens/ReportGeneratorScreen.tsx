import React, { useState, useCallback } from 'react';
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
import { getOrgId } from '../services/syncEngine';
import {
  listReportTypes,
  generateReport,
  ReportType,
} from '../services/reporting';
import { formatMoney } from '../services/finance';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  yield_analysis: 'Analisis Panen',
  cost_analysis: 'Analisis Biaya',
  farm_performance: 'Performa Perkebunan',
  satellite_summary: 'Ringkasan Satelit',
  harvest_summary: 'Ringkasan Panen',
};

const REPORT_TYPE_DESCRIPTIONS: Record<ReportType, string> = {
  yield_analysis: 'Analisis hasil panen per lahan dan siklus tanam',
  cost_analysis: 'Analisis biaya operasional dan material',
  farm_performance: 'Kinerja perkebunan secara menyeluruh',
  satellite_summary: 'Ringkasan citra satelit dan NDVI',
  harvest_summary: 'Ringkasan data panen per tanaman',
};

export default function ReportGeneratorScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [reportTypes, setReportTypes] = useState<ReportType[]>([]);
  const [selectedType, setSelectedType] = useState<ReportType | null>(null);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [fieldId, setFieldId] = useState<string>('');
  const [farmId, setFarmId] = useState<string>('');
  const [cropCycleId, setCropCycleId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTypes = useCallback(async () => {
    try {
      const orgId = await getOrgId();
      if (!orgId) {
        setError('Organisasi tidak tersedia. Silakan login ulang.');
        return;
      }
      const data = await listReportTypes(orgId);
      setReportTypes(data.reportTypes);
      if (data.reportTypes.length > 0) {
        setSelectedType(data.reportTypes[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat jenis laporan');
    }
  }, []);

  const generate = useCallback(async () => {
    if (!selectedType) return;
    const orgId = await getOrgId();
    if (!orgId) {
      setError('Organisasi tidak tersedia. Silakan login ulang.');
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const parameters: Record<string, string> = {};
      if (startDate) parameters.startDate = startDate;
      if (endDate) parameters.endDate = endDate;
      if (fieldId) parameters.fieldId = fieldId;
      if (farmId) parameters.farmId = farmId;
      if (cropCycleId) parameters.cropCycleId = cropCycleId;

      const result = await generateReport({
        organizationId: orgId,
        type: selectedType,
        parameters: Object.keys(parameters).length > 0 ? parameters : undefined,
      });

      navigation.navigate('ReportDetail', {
        reportId: result.reportId,
        type: result.type,
        generatedAt: result.generatedAt,
        summary: result.summary,
        data: result.data,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghasilkan laporan');
    } finally {
      setGenerating(false);
    }
  }, [selectedType, startDate, endDate, fieldId, farmId, cropCycleId, navigation]);

  if (loading && reportTypes.length === 0) {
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
        <Text style={styles.headerTitle}>Generate Laporan</Text>
        <Text style={styles.headerSubtitle}>
          Pilih jenis laporan dan atur parameter
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Jenis Laporan</Text>
        {reportTypes.map((t) => {
          const isSelected = selectedType === t;
          return (
            <TouchableOpacity
              key={t}
              style={[styles.typeButton, isSelected && styles.typeButtonSelected]}
              onPress={() => setSelectedType(t)}
              activeOpacity={0.8}
            >
              <Text style={[styles.typeName, isSelected ? { color: '#fff' } : { color: colors.foreground }]}>
                {REPORT_TYPE_LABELS[t]}
              </Text>
              <Text style={styles.typeDesc}>
                {REPORT_TYPE_DESCRIPTIONS[t]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Parameter (Opsional)</Text>
        <Input
          value={startDate}
          onChangeText={setStartDate}
          placeholder="YYYY-MM-DD"
          label="Tanggal Mulai"
        />
        <Input
          value={endDate}
          onChangeText={setEndDate}
          placeholder="YYYY-MM-DD"
          label="Tanggal Berakhir"
        />
        <Input
          value={fieldId}
          onChangeText={setFieldId}
          placeholder="ID Lahan"
          label="Field ID"
        />
        <Input
          value={farmId}
          onChangeText={setFarmId}
          placeholder="ID Perkebunan"
          label="Farm ID"
        />
        <Input
          value={cropCycleId}
          onChangeText={setCropCycleId}
          placeholder="ID Siklus Tanam"
          label="Crop Cycle ID"
        />
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <Button
        onPress={generate}
        disabled={generating || !selectedType}
        loading={generating}
        style={styles.generateButton}
      >
        {generating ? 'Menghasilkan...' : 'Generate Laporan'}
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
    marginBottom: 20,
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
  typeButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  typeButtonSelected: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  typeName: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  typeDesc: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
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
  generateButton: {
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
