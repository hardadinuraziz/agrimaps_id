import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Badge } from './Badge';

type WorkerStatusBadgeProps = {
  status: string;
};

const STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  active: 'default',
  inactive: 'secondary',
  on_leave: 'destructive',
};

const STATUS_LABELS: Record<string, string> = {
  active: 'Aktif',
  inactive: 'Tidak Aktif',
  on_leave: 'Cuti',
};

export function WorkerStatusBadge({ status }: WorkerStatusBadgeProps) {
  const { colors } = useTheme();
  const label = STATUS_LABELS[status] ?? status;
  const variant = STATUS_VARIANTS[status] ?? 'default';

  return (
    <Badge variant={variant}>
      {label}
    </Badge>
  );
}

const styles = StyleSheet.create({});
