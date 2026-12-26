import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { formatMoney } from '../../services/finance';
import type { MarketPriceListItem } from '../../types/offline';

type PriceCardProps = {
  item: MarketPriceListItem;
  onPress?: (id: string) => void;
};

export function PriceCard({ item, onPress }: PriceCardProps) {
  const { colors } = useTheme();
  const colorMap: Record<'up' | 'down' | 'neutral', string> = {
    up: '#16a34a',
    down: '#ef4444',
    neutral: '#6b7280',
  };
  const changeColor = colorMap[item.changeDirection];
  const changeSign = item.changeDirection === 'up' ? '+' : item.changeDirection === 'down' ? '' : '';
  const changePercentText = item.changePercent != null
    ? `${changeSign}${item.changePercent.toFixed(2)}%`
    : '--';

  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <View style={styles.headerRow}>
        <View style={styles.commodityInfo}>
          <Text style={[styles.commodityName, { color: colors.foreground }]}>
            {item.commodityName}
          </Text>
          <Text style={[styles.commodityCode, { color: colors.mutedForeground }]}>
            {item.commodityCode} • {item.unit}
          </Text>
        </View>
        <View style={styles.priceChange}>
          <Text style={[styles.price, { color: colors.foreground }]}>
            {formatMoney(item.priceCents, item.currency)}
          </Text>
          <View style={[styles.changeRow, { alignItems: 'center' }]}>
            <View
              style={[styles.changeDot, { backgroundColor: changeColor }]}
            />
            <Text style={[styles.changeText, { color: changeColor }]}>
              {changePercentText}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.metaRow}>
        <Text style={[styles.meta, { color: colors.mutedForeground }]}>
          {new Date(item.priceDate).toLocaleDateString('id-ID', {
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  commodityInfo: {
    flex: 1,
  },
  commodityName: {
    fontSize: 17,
    fontWeight: '700',
  },
  commodityCode: {
    fontSize: 13,
  },
  priceChange: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: 20,
    fontWeight: '700',
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  changeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  changeText: {
    fontSize: 13,
    fontWeight: '600',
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
