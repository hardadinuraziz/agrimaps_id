import React from 'react';
import {
  Text,
  View,
  TouchableOpacity,
  Switch,
  StyleSheet,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import type { PriceAlert } from '../../types/offline';
import { formatMoney } from '../../services/finance';

type PriceAlertToggleProps = {
  alert: PriceAlert;
  onToggle: (id: string, isActive: boolean) => void;
  onPress?: (id: string) => void;
};

export function PriceAlertToggle({ alert, onToggle, onPress }: PriceAlertToggleProps) {
  const { colors } = useTheme();
  const typeLabel = alert.thresholdType === 'above' ? 'Di atas' : 'Di bawah';
  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <View style={styles.row}>
        <View style={styles.info}>
          <Text style={[styles.title, { color: colors.foreground }]}>
            {alert.commodityName ?? 'Komoditas'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            {typeLabel} {formatMoney(alert.thresholdCents, alert.currency)}
          </Text>
        </View>
        <Switch
          value={alert.isActive}
          onValueChange={(value) => onToggle(alert.id, value)}
          trackColor={{ false: colors.border, true: colors.primary }}
        />
      </View>
      {alert.triggeredAt && (
        <View style={styles.triggered}>
          <Text style={[styles.triggeredText, { color: '#ef4444' }]}>
            Terpicu pada {new Date(alert.triggeredAt).toLocaleDateString('id-ID')}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  info: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  triggered: {
    marginTop: 8,
  },
  triggeredText: {
    fontSize: 12,
  },
});
