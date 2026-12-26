import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

type PriceChangeBadgeProps = {
  changePercent: number | null;
  style?: any;
};

export function PriceChangeBadge({ changePercent, style }: PriceChangeBadgeProps) {
  const { colors } = useTheme();
  const isUp = changePercent != null && changePercent > 0;
  const isDown = changePercent != null && changePercent < 0;
  const color = isUp ? '#16a34a' : isDown ? '#ef4444' : '#6b7280';
  const text = changePercent != null
    ? `${isUp ? '+' : ''}${changePercent.toFixed(2)}%`
    : '--';

  return (
    <View style={[styles.badge, { backgroundColor: color }, style]}>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
});
