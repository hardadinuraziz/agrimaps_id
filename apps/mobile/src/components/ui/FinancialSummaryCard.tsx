import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { formatMoney } from '../../services/finance';

type FinancialSummaryCardProps = {
  label: string;
  amountCents: number;
  currency: string;
  variant: 'income' | 'expense' | 'net';
};

export function FinancialSummaryCard({
  label,
  amountCents,
  currency,
  variant,
}: FinancialSummaryCardProps) {
  const { colors } = useTheme();
  const colorMap: Record<'income' | 'expense' | 'net', string> = {
    income: colors.primary,
    expense: colors.destructive,
    net: colors.foreground,
  };
  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <Text style={[styles.label, { color: colors.mutedForeground }]}>{label}</Text>
      <Text
        style={[
          styles.value,
          { color: colorMap[variant] },
        ]}
      >
        {formatMoney(amountCents, currency)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
  },
  label: {
    fontSize: 13,
    marginBottom: 6,
  },
  value: {
    fontSize: 20,
    fontWeight: '700',
  },
});
