import React from 'react';
import { Text, View, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Badge } from './Badge';

type ObservationTypeBadgeProps = {
  observationType: string;
};

const TYPE_LABELS: Record<string, string> = {
  crop_health: 'Kesehatan Tanaman',
  pest_disease: 'Hama dan Penyakit',
  worker_activity: 'Aktivitas Pekerja',
};

export function ObservationTypeBadge({ observationType }: ObservationTypeBadgeProps) {
  const { colors } = useTheme();
  const label = TYPE_LABELS[observationType] ?? observationType;

  const variantMap: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    crop_health: 'default',
    pest_disease: 'destructive',
    worker_activity: 'secondary',
  };

  return (
    <Badge variant={variantMap[observationType] ?? 'default'}>
      {label}
    </Badge>
  );
}

const styles = StyleSheet.create({});
