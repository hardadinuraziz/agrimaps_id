import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

type ReportData = {
  reportId: string;
  type: string;
  generatedAt: string;
  summary: any;
  data: any;
};

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  route: {
    params: ReportData;
  };
};

const REPORT_TYPE_LABELS: Record<string, string> = {
  yield_analysis: 'Analisis Panen',
  cost_analysis: 'Analisis Biaya',
  farm_performance: 'Performa Perkebunan',
  satellite_summary: 'Ringkasan Satelit',
  harvest_summary: 'Ringkasan Panen',
};

export default function ReportDetailScreen({
  navigation,
  route,
}: Props) {
  const { colors } = useTheme();
  const { reportId, type, generatedAt, summary, data } = route.params;

  const typeLabel = REPORT_TYPE_LABELS[type] ?? type;

  const summaryItems = summary ? Object.entries(summary).map(([key, value]) => {
    const label = key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (str) => str.toUpperCase());
    return { label, value: value };
  }) : [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{typeLabel}</Text>
          <Text style={styles.headerSubtitle}>
            {new Date(generatedAt).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </View>
      </View>

      <View style={styles.reportCard}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          ID Laporan
        </Text>
        <Text style={styles.reportId}>{reportId}</Text>
      </View>

      {summaryItems.length > 0 && (
        <View style={styles.summaryCard}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Ringkasan
          </Text>
          {summaryItems.map((item) => (
            <View key={item.label} style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>
                {item.label}
              </Text>
              <Text style={[styles.summaryValue, { color: colors.foreground }]}>
                {String(item.value)}
              </Text>
            </View>
          ))}
        </View>
      )}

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
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    padding: 8,
  },
  backText: {
    fontSize: 20,
    color: '#64748b',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748b',
  },
  reportCard: {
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
    marginBottom: 8,
  },
  reportId: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3b82f6',
    fontFamily: 'monospace',
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  bottomSpacer: {
    height: 20,
  },
});
