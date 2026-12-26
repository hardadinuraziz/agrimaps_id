import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import type { LatLng } from '../../types/navigation';
import { polygonToGeoJSON, geoJSONToPolygon } from '../../services/polygonValidation';
import { Button } from './Button';

type GeoJSONImportExportProps = {
  points: LatLng[];
  onImport: (points: LatLng[]) => void;
  onExport: (geojson: string) => void;
  exporting: boolean;
};

export function GeoJSONImportExport({
  points,
  onImport,
  onExport,
  exporting,
}: GeoJSONImportExportProps) {
  const { colors } = useTheme();
  const [importDialog, setImportDialog] = useState(false);
  const [geojsonInput, setGeojsonInput] = useState('');

  const handleExport = useCallback(() => {
    if (points.length < 3) {
      Alert.alert('Tidak dapat diekspor', 'Buat poligon minimal 3 titik terlebih dahulu.');
      return;
    }
    const geojson = polygonToGeoJSON(points);
    onExport(JSON.stringify(geojson, null, 2));
  }, [points, onExport]);

  const handleImport = useCallback(() => {
    try {
      const parsed = JSON.parse(geojsonInput);
      const polygon = geoJSONToPolygon(parsed);
      if (!polygon) {
        Alert.alert('Import gagal', 'Format GeoJSON tidak valid atau tidak memiliki poligon.');
        return;
      }
      onImport(polygon);
      setImportDialog(false);
      setGeojsonInput('');
    } catch {
      Alert.alert('Import gagal', 'GeoJSON tidak valid. Pastikan format JSON benar.');
    }
  }, [geojsonInput, onImport]);

  const handleCloseImport = useCallback(() => {
    setImportDialog(false);
    setGeojsonInput('');
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.buttonRow}>
        <Button
          variant="outline"
          onPress={handleExport}
          disabled={exporting || points.length < 3}
          style={styles.exportButton}
        >
          {exporting ? 'Mengekspor...' : 'Ekspor GeoJSON'}
        </Button>
        <Button
          variant="ghost"
          onPress={() => setImportDialog(true)}
          style={styles.importButton}
        >
          Impor GeoJSON
        </Button>
      </View>

      {importDialog && (
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Impor GeoJSON</Text>
              <TouchableOpacity onPress={handleCloseImport} activeOpacity={0.7}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.modalHint}>
              Tempelkan GeoJSON Polygon Feature di bawah ini:
            </Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={[styles.textInput, { color: colors.foreground }]}
                value={geojsonInput}
                onChangeText={setGeojsonInput}
                multiline
                numberOfLines={6}
                placeholder='{"type": "Feature", "geometry": {"type": "Polygon", "coordinates": [[[106.8456, -6.2088], ...]]}}'
              />
            </View>
            <View style={styles.modalActions}>
              <Button
                variant="ghost"
                onPress={handleCloseImport}
                style={styles.cancelButton}
              >
                Batal
              </Button>
              <Button onPress={handleImport} style={styles.importConfirmButton}>
                Impor
              </Button>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  exportButton: {
    flex: 1,
  },
  importButton: {
    flex: 1,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 200,
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    width: '85%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  modalClose: {
    fontSize: 20,
    color: '#64748b',
  },
  modalHint: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
  },
  inputContainer: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    marginBottom: 16,
  },
  textInput: {
    fontFamily: 'monospace',
    fontSize: 11,
    padding: 12,
    color: '#0f172a',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelButton: {
    flex: 1,
  },
  importConfirmButton: {
    flex: 1,
  },
});
