import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { filterMenuItemsByRole } from '../services/auth';

type Props = { navigation: any; user?: any };

const menuItems = [
  { title: 'Fields', subtitle: 'Manage fields & boundaries', screen: 'FieldsList', icon: '🗺️' },
  { title: 'Crop Cycles', subtitle: 'Track planting & harvest', screen: 'CropCycles', icon: '🌱' },
  { title: 'Farm Activities', subtitle: 'Log farm operations', screen: 'FarmActivities', icon: '📋' },
  { title: 'Harvests', subtitle: 'Record harvest data', screen: 'Harvests', icon: '🌾' },
  { title: 'Satellite', subtitle: 'NDVI & imagery', screen: 'Satellite', icon: '🛰️' },
  { title: 'AI Predictions', subtitle: 'Crop yield & anomalies', screen: 'AIPredictions', icon: '🤖' },
  { title: 'Finance', subtitle: 'Pemasukan & pengeluaran', screen: 'FinancialDashboard', icon: '💰' },
  { title: 'Peta Lanjutan', subtitle: 'GIS & pengukuran lahan', screen: 'AdvancedMap', icon: '🗺️' },
  { title: 'Tenaga Kerja', subtitle: 'Kelola pekerja & tugas', screen: 'WorkforceDashboard', icon: '👥' },
  { title: 'Notifikasi', subtitle: 'Kelola pemberitahuan', screen: 'NotificationList', icon: '𔔩' },
  { title: 'Harga Komoditas', subtitle: 'Harga pasar & peringatan', screen: 'MarketOverview', icon: '📈' },
  { title: 'Peralatan', subtitle: 'Kelola mesin & peralatan', screen: 'EquipmentList', icon: '🚜' },
  { title: 'Langganan', subtitle: 'Paket langganan & pembayaran', screen: 'SubscriptionList', icon: '💳' },
  { title: 'Metode Pembayaran', subtitle: 'Kelola metode pembayaran', screen: 'PaymentMethods', icon: '🏦' },
  { title: 'Faktur', subtitle: 'Daftar faktur & tagihan', screen: 'InvoiceList', icon: '🧾' },
  { title: 'Analitik', subtitle: 'Ringkasan & laporan keuangan', screen: 'AnalyticsDashboard', icon: '📊' },
  { title: 'Laporan', subtitle: 'Ekspor data & laporan', screen: 'Reports', icon: '📄' },
  { title: 'Resolusi Konflik', subtitle: 'Selesaikan konflik sinkronisasi', screen: 'ConflictResolution', icon: '⚠️' },
  { title: 'Peta Offline', subtitle: 'Kelola paket peta offline', screen: 'OfflineMaps', icon: '📥' },
];

export default function HomeScreen({ navigation, user }: Props) {
  const { colors } = useTheme();
  const visibleItems = filterMenuItemsByRole(menuItems, user);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.greeting, { color: colors.foreground }]}>AgriMap AI</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Farm management at your fingertips
        </Text>
      </View>

      <View style={styles.grid}>
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.screen}
            style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => navigation.navigate(item.screen)}
            activeOpacity={0.7}
          >
            <Text style={styles.icon}>{item.icon}</Text>
            <Text style={[styles.title, { color: colors.foreground }]}>{item.title}</Text>
            <Text style={[styles.desc, { color: colors.mutedForeground }]}>{item.subtitle}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 20, paddingTop: 16 },
  greeting: { fontSize: 28, fontWeight: '700' },
  subtitle: { fontSize: 14, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 12 },
  card: {
    width: '47%',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  icon: { fontSize: 32, marginBottom: 8 },
  title: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
  desc: { fontSize: 11, textAlign: 'center', marginTop: 4 },
});
