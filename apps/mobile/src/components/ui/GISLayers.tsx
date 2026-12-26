import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Badge } from './Badge';

type MapLayer = {
  value: 'standard' | 'satellite' | 'hybrid' | 'terrain';
  label: string;
  icon: string;
};

const LAYERS: MapLayer[] = [
  { value: 'standard', label: 'Standar', icon: '🗺️' },
  { value: 'satellite', label: 'Satelit', icon: '🛰️' },
  { value: 'hybrid', label: 'Hibrida', icon: '🔄' },
  { value: 'terrain', label: 'Topografi', icon: '⛰️' },
];

type GISLayersProps = {
  mapType: 'standard' | 'satellite' | 'hybrid' | 'terrain';
  onMapTypeChange: (mapType: 'standard' | 'satellite' | 'hybrid' | 'terrain') => void;
};

export function GISLayers({
  mapType,
  onMapTypeChange,
}: GISLayersProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Layar Peta</Text>
      <View style={styles.layerGrid}>
        {LAYERS.map((layer) => {
          const isActive = mapType === layer.value;
          return (
            <TouchableOpacity
              key={layer.value}
              style={[
                styles.layerButton,
                isActive && styles.layerButtonActive,
              ]}
              onPress={() => onMapTypeChange(layer.value)}
              activeOpacity={0.7}
            >
              <Text style={styles.layerIcon}>{layer.icon}</Text>
              <Text style={[styles.layerLabel, { color: isActive ? colors.primary : colors.foreground }]}>
                {layer.label}
              </Text>
              {isActive && (
                <View style={styles.activeIndicator} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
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
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 8,
  },
  layerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  layerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f3f4f6',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    minWidth: 90,
  },
  layerButtonActive: {
    backgroundColor: '#dcfce7',
    borderColor: '#059669',
  },
  layerIcon: {
    fontSize: 18,
  },
  layerLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  activeIndicator: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#059669',
  },
});
