import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { formatMoney } from '../../services/finance';

type BudgetProgressBarProps = {
  categoryName: string;
  spentCents: number;
  budgetCents: number;
  currency: string;
};

export function BudgetProgressBar({
  categoryName,
  spentCents,
  budgetCents,
  currency,
}: BudgetProgressBarProps) {
  const { colors } = useTheme();
  const percentage = budgetCents > 0 ? Math.min(spentCents / budgetCents, 1) : 0;
  const isOver = spentCents > budgetCents;
  const remaining = budgetCents - spentCents;
  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.categoryName, { color: colors.foreground }]}>
          {categoryName}
        </Text>
        <Text style={[styles.percent, { color: isOver ? colors.destructive : colors.mutedForeground }]}>
          {(percentage * 100).toFixed(0)}%
        </Text>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${percentage * 100}%`, backgroundColor: isOver ? colors.destructive : colors.primary },
          ]}
        />
      </View>
      <View style={styles.footerRow}>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>
          Terpakai: {formatMoney(spentCents, currency)}
        </Text>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>
          Sisa: {formatMoney(Math.max(remaining, 0), currency)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
  },
  percent: {
    fontSize: 14,
    fontWeight: '700',
  },
  track: {
    height: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 12,
  },
});
