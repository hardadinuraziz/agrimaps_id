import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList, Field } from '../types/navigation';
import api from '../services/api';
import GisBridge from '../services/gisBridge';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'FieldDetail'>;
  route: { params: { fieldId: string } };
};

export default function FieldDetailScreen({ navigation, route }: Props) {
  const { fieldId } = route.params;
  const [field, setField] = useState<Field | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getField(fieldId)
      .then((data) => {
        if (active) {
          setField(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load field');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [fieldId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#059669" />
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

  const measurement = field?.boundary
    ? GisBridge.measurePolygon(field.boundary)
    : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.heroTitle}>{field?.name ?? 'Field'}</Text>
        {field?.fieldCode && (
          <Text style={styles.heroCode}>{field.fieldCode}</Text>
        )}
        <Text style={styles.heroStatus}>{field?.status}</Text>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Details</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Crop Type</Text>
          <Text style={styles.infoValue}>{field?.cropType ?? '—'}</Text>
        </View>
        {measurement && (
          <>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Area</Text>
              <Text style={styles.infoValue}>
                {measurement.areaHectares.toFixed(4)} ha
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Perimeter</Text>
              <Text style={styles.infoValue}>
                {measurement.perimeterMeters.toFixed(2)} m
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Centroid</Text>
              <Text style={styles.infoValue}>
                {measurement.centroid.latitude.toFixed(5)},{' '}
                {measurement.centroid.longitude.toFixed(5)}
              </Text>
            </View>
          </>
        )}
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() =>
          navigation.navigate('FieldMap', {
            fieldId: field?.id ?? fieldId,
            fieldName: field?.name ?? 'Field',
          })
        }
      >
        <Text style={styles.buttonText}>View on Map</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.secondaryButton]}
        onPress={() =>
          navigation.navigate('PolygonDraw', {
            farmId: 'current',
            fieldId: field?.id,
          })
        }
      >
        <Text style={styles.secondaryButtonText}>Edit Boundary</Text>
      </TouchableOpacity>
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
    paddingBottom: 32,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
  },
  hero: {
    backgroundColor: '#059669',
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
  },
  heroCode: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  heroStatus: {
    fontSize: 12,
    color: '#d1fae5',
    marginTop: 8,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  infoLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  button: {
    backgroundColor: '#059669',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#059669',
  },
  secondaryButtonText: {
    color: '#059669',
    fontSize: 16,
    fontWeight: '700',
  },
});
