import React from 'react';
import {
  Text,
  View,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { formatMoney } from '../../services/finance';
import type { FinancialTransactionListItem } from '../../types/offline';

type TransactionCardProps = {
  item: FinancialTransactionListItem;
  onPress?: (id: string) => void;
};

export function TransactionCard({ item, onPress }: TransactionCardProps) {
  const { colors } = useTheme();
  const isIncome = item.type === 'income';
  const color = isIncome ? '#16a34a' : '#ef4444';
  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card }]}
      onPress={() => onPress?.(item.id)}
      activeOpacity={0.7}
    >
      <View style={styles.row}>
        <View style={styles.categoryChip}>
          <View
            style={[
              styles.colorDot,
              { backgroundColor: item.categoryColor ?? '#6b7280' },
            ]}
          />
          <Text style={[styles.categoryName, { color: colors.foreground }]}>
            {item.categoryName ?? 'Kategori Lainnya'}
          </Text>
        </View>
        <Text style={[styles.typeLabel, { color }]}>
          {item.typeLabel}
        </Text>
      </View>
      <Text style={[styles.amount, { color: colors.foreground }]}>
        {formatMoney(item.amountCents, item.currency)}
      </Text>
      <View style={styles.metaRow}>
        <Text style={[styles.meta, { color: colors.mutedForeground }]}>
          {new Date(item.transactionDate).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
          })}
        </Text>
        {item.syncStatus !== 'synced' && (
          <Text style={[styles.meta, { color: '#f59e0b' }]}>
            {item.syncStatus === 'pending' ? 'Tertunda' : 'Sinkronisasi'}
          </Text>
        )}
      </View>
    </TouchableOpacity>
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
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryName: {
    fontSize: 13,
    fontWeight: '600',
  },
  typeLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  amount: {
    fontSize: 18,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  meta: {
    fontSize: 12,
  },
});
