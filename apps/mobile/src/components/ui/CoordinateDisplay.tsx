import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import type { LatLng } from '../../types/navigation';

type CoordinateDisplayProps = {
  coordinate: LatLng | null;
  showAccuracy?: boolean;
  accuracy?: number | null;
};

export function CoordinateDisplay({
  coordinate,
  showAccuracy = false,
  accuracy,
}: CoordinateDisplayProps) {
  const { colors } = useTheme();

  if (!coordinate) {
    return (
      <View style={styles.container}>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>
          Koordinat belum tersedia
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.label}>Lintang</Text>
        <Text style={styles.value}>{coordinate.latitude.toFixed(6)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Bujur</Text>
        <Text style={styles.value}>{coordinate.longitude.toFixed(6)}</Text>
      </View>
      {showAccuracy && accuracy != null && (
        <View style={styles.row}>
          <Text style={styles.label}>Akurasi</Text>
          <Text style={styles.value}>{accuracy!.toFixed(1)} m</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    minWidth: 140,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  label: {
    fontSize: 11,
    color: '#64748b',
  },
  value: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f172a',
    fontFamily: 'monospace',
  },
});
