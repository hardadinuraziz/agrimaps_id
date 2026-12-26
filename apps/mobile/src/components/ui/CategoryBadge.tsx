import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import type { FinancialTransactionType } from '../../types/offline';

type CategoryBadgeProps = {
  name: string;
  color: string;
  type: FinancialTransactionType;
};

export function CategoryBadge({ name, color, type }: CategoryBadgeProps) {
  const borderColor = type === 'income' ? '#16a34a' : '#ef4444';
  return (
    <View style={[styles.badge, { borderColor, backgroundColor: color }]}>
      <Text style={styles.text}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
});
