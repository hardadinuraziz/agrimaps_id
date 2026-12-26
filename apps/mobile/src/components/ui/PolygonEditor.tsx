import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import type { LatLng } from '../../types/navigation';
import { Button } from './Button';
import { Badge } from './Badge';
import { useTheme } from '../../theme/ThemeProvider';

type PolygonEditorProps = {
  points: LatLng[];
  onPointsChange: (points: LatLng[]) => void;
  onAddPoint: (coordinate: LatLng) => void;
  onUndo: () => void;
  onClear: () => void;
  isDrawing: boolean;
  setIsDrawing: (isDrawing: boolean) => void;
  measurement: { areaHectares: number; perimeterMeters: number } | null;
  saving: boolean;
  onSave: () => void;
};

export function PolygonEditor({
  points,
  onPointsChange,
  onAddPoint,
  onUndo,
  onClear,
  isDrawing,
  setIsDrawing,
  measurement,
  saving,
  onSave,
}: PolygonEditorProps) {
  const { colors } = useTheme();

  const handleMapPress = useCallback(
    (coordinate: LatLng) => {
      if (!isDrawing) return;
      onAddPoint(coordinate);
    },
    [isDrawing, onAddPoint],
  );

  const handleUndo = useCallback(() => {
    onUndo();
  }, [onUndo]);

  const handleClear = useCallback(() => {
    onClear();
  }, [onClear]);

  const handleToggleDrawing = useCallback(() => {
    setIsDrawing(!isDrawing);
  }, [setIsDrawing, isDrawing]);

  const handleSave = useCallback(() => {
    if (points.length < 3) {
      Alert.alert('Poligon tidak valid', 'Batasan lapangan membutuhkan minimal 3 titik.');
      return;
    }
    onSave();
  }, [points.length, onSave]);

  return (
    <View style={styles.container}>
      <View style={styles.drawingControls}>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            isDrawing && styles.toggleButtonActive,
          ]}
          onPress={handleToggleDrawing}
          activeOpacity={0.7}
        >
          <Text style={[styles.toggleText, { color: isDrawing ? colors.primary : colors.foreground }]}>
            {isDrawing ? 'Selesai Gambar' : 'Mulai Gambar'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.toolButton}
          onPress={handleUndo}
          activeOpacity={0.7}
          disabled={points.length === 0}
        >
          <Text style={[styles.toolText, { color: points.length === 0 ? colors.mutedForeground : colors.foreground }]}>
            Undo
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.toolButton}
          onPress={handleClear}
          activeOpacity={0.7}
          disabled={points.length === 0}
        >
          <Text style={[styles.toolText, { color: points.length === 0 ? colors.mutedForeground : colors.foreground }]}>
            Bersihkan
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.pointsInfo}>
        <Text style={styles.pointsLabel}>
          Vertices: {points.length}
        </Text>
        <Badge
          variant={points.length >= 3 ? 'default' : 'secondary'}
          style={styles.verticesBadge}
        >
          {points.length >= 3 ? 'Valid' : 'Butuh 3+ titik'}
        </Badge>
      </View>

      {measurement && (
        <View style={styles.measurementCard}>
          <Text style={styles.measurementTitle}>Pengukuran</Text>
          <View style={styles.measurementRow}>
            <Text style={styles.measurementLabel}>Luas</Text>
            <Text style={styles.measurementValue}>
              {measurement.areaHectares.toFixed(4)} ha
            </Text>
          </View>
          <View style={styles.measurementRow}>
            <Text style={styles.measurementLabel}>Keliling</Text>
            <Text style={styles.measurementValue}>
              {measurement.perimeterMeters.toFixed(2)} m
            </Text>
          </View>
        </View>
      )}

      <TouchableOpacity
        style={[
          styles.saveButton,
          (points.length < 3 || saving) && styles.saveButtonDisabled,
        ]}
        onPress={handleSave}
        activeOpacity={0.7}
        disabled={points.length < 3 || saving}
      >
        <Text style={styles.saveButtonText}>
          {saving ? 'Menyimpan...' : 'Simpan Batasan'}
        </Text>
      </TouchableOpacity>

      {/* Invisible overlay to capture map press events */}
      <View style={styles.pressOverlay} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 8,
    zIndex: 100,
  },
  drawingControls: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  toggleButton: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  toggleButtonActive: {
    backgroundColor: '#dcfce7',
    borderColor: '#059669',
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
  },
  toolButton: {
    backgroundColor: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    minWidth: 70,
  },
  toolText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pointsInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pointsLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  verticesBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  measurementCard: {
    backgroundColor: '#f0fdf4',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  measurementTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#065f46',
    marginBottom: 8,
  },
  measurementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#bbf7d0',
    marginBottom: 4,
  },
  measurementLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  measurementValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  saveButton: {
    backgroundColor: '#059669',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  pressOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
  },
});
