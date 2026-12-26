import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { haversineDistance } from '../../services/geometry';
import type { LatLng } from '../../types/navigation';
import { Badge } from './Badge';

type DistanceMeasurementProps = {
  pointA: LatLng | null;
  pointB: LatLng | null;
  onSetPointA: (coordinate: LatLng) => void;
  onSetPointB: (coordinate: LatLng) => void;
  onClear: () => void;
};

export function DistanceMeasurement({
  pointA,
  pointB,
  onSetPointA,
  onSetPointB,
  onClear,
}: DistanceMeasurementProps) {
  const { colors } = useTheme();
  const [measuringMode, setMeasuringMode] = useState<'A' | 'B' | null>('A');

  const distance = pointA && pointB
    ? haversineDistance(pointA, pointB)
    : null;

  const handleSetPointA = useCallback(
    (coordinate: LatLng) => {
      onSetPointA(coordinate);
      setMeasuringMode('B');
    },
    [onSetPointA],
  );

  const handleSetPointB = useCallback(
    (coordinate: LatLng) => {
      onSetPointB(coordinate);
      setMeasuringMode('A');
    },
    [onSetPointB],
  );

  const handleClear = useCallback(() => {
    onClear();
    setMeasuringMode('A');
  }, [onClear]);

  const handleToggleMode = useCallback(() => {
    setMeasuringMode((prev) => (prev === 'A' ? 'B' : 'A'));
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Jarak</Text>
        <TouchableOpacity onPress={handleToggleMode} activeOpacity={0.7}>
          <Text style={styles.toggleText}>Tukar Titik</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.pointCard}>
        <View style={styles.pointRow}>
          <View style={styles.pointIndicator}>
            <Badge variant="default">
              A
            </Badge>
          </View>
          <View style={styles.pointInfo}>
            <Text style={styles.pointLabel}>Titik A</Text>
            {pointA ? (
              <Text style={styles.pointValue}>
                {pointA.latitude.toFixed(5)}, {pointA.longitude.toFixed(5)}
              </Text>
            ) : (
              <Text style={[styles.pointValue, { color: colors.mutedForeground }]}>
                Tekan peta untuk menetapkan
              </Text>
            )}
          </View>
          <TouchableOpacity
            style={styles.setButton}
            onPress={() => setMeasuringMode('A')}
            activeOpacity={0.7}
          >
            <Text style={styles.setButtonText}>{measuringMode === 'A' ? 'Aktif' : 'Set A'}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.divider} />
        <View style={styles.pointRow}>
          <View style={styles.pointIndicator}>
            <Badge variant="secondary">
              B
            </Badge>
          </View>
          <View style={styles.pointInfo}>
            <Text style={styles.pointLabel}>Titik B</Text>
            {pointB ? (
              <Text style={styles.pointValue}>
                {pointB.latitude.toFixed(5)}, {pointB.longitude.toFixed(5)}
              </Text>
            ) : (
              <Text style={[styles.pointValue, { color: colors.mutedForeground }]}>
                Tekan peta untuk menetapkan
              </Text>
            )}
          </View>
          <TouchableOpacity
            style={styles.setButton}
            onPress={() => setMeasuringMode('B')}
            activeOpacity={0.7}
          >
            <Text style={styles.setButtonText}>{measuringMode === 'B' ? 'Aktif' : 'Set B'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {distance !== null && (
        <View style={styles.distanceCard}>
          <Text style={styles.distanceTitle}>Jarak Geodesis</Text>
          <Text style={styles.distanceValue}>
            {distance >= 1000 ? (distance / 1000).toFixed(3) + ' km' : distance.toFixed(1) + ' m'}
          </Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.clearButton}
        onPress={handleClear}
        activeOpacity={0.7}
      >
        <Text style={styles.clearButtonText}>Bersihkan</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  toggleText: {
    fontSize: 11,
    color: '#64748b',
  },
  pointCard: {
    marginBottom: 12,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  pointIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointInfo: {
    flex: 1,
  },
  pointLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  pointValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  setButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  setButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#059669',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginHorizontal: -8,
  },
  distanceCard: {
    backgroundColor: '#f0fdf4',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    alignItems: 'center',
  },
  distanceTitle: {
    fontSize: 12,
    color: '#065f46',
    fontWeight: '600',
    marginBottom: 4,
  },
  distanceValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#059669',
  },
  clearButton: {
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  clearButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#dc2626',
  },
});
