import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Badge } from './Badge';
import type { ObservationListItem } from '../../types/offline';

type ObservationCardProps = {
  item: ObservationListItem;
  onPress: (item: ObservationListItem) => void;
  onDelete?: (id: string) => void;
};

const TYPE_LABELS: Record<string, string> = {
  crop_health: 'Kesehatan Tanaman',
  pest_disease: 'Hama dan Penyakit',
  worker_activity: 'Aktivitas Pekerja',
};

const TYPE_COLORS: Record<string, string> = {
  crop_health: '#16a34a',
  pest_disease: '#ef4444',
  worker_activity: '#2563eb',
};

export function ObservationCard({
  item,
  onPress,
  onDelete,
}: ObservationCardProps) {
  const { colors } = useTheme();
  const label = TYPE_LABELS[item.observationType] ?? item.observationType;
  const typeColor = TYPE_COLORS[item.observationType] ?? colors.primary;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Badge variant="default">
            {label}
          </Badge>
          <Badge
            variant={item.syncStatus === 'synced' ? 'default' : 'secondary'}
            style={styles.syncBadge}
          >
            {item.syncStatus === 'synced' ? 'Disinkronkan' : 'Tertunda'}
          </Badge>
        </View>

        {item.notes && (
          <View style={styles.notesSection}>
            <Text style={styles.notesText}>{item.notes}</Text>
          </View>
        )}

        <View style={styles.metaRow}>
          {item.gpsLat != null && item.gpsLon != null && (
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>GPS</Text>
              <Text style={styles.metaValue}>
                {item.gpsLat.toFixed(5)}, {item.gpsLon.toFixed(5)}
              </Text>
            </View>
          )}
          {item.photoUri && (
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Foto</Text>
              <Text style={styles.metaValue}>1 foto</Text>
            </View>
          )}
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Waktu</Text>
            <Text style={styles.metaValue}>
              {item.createdAt ?? '—'}
            </Text>
          </View>
        </View>
      </View>

      {item.photoUri && (
        <Image
          source={{ uri: item.photoUri }}
          style={styles.thumbnail}
          resizeMode="cover"
        />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  syncBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  notesSection: {
    marginBottom: 8,
  },
  notesText: {
    fontSize: 14,
    color: '#0f172a',
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  metaItem: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  metaValue: {
    fontSize: 13,
    color: '#0f172a',
    fontWeight: '600',
  },
  thumbnail: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 60,
    height: 60,
    borderRadius: 8,
  },
});
