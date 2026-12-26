import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Badge } from './Badge';

type TaskStatusBadgeProps = {
  status: string;
};

const STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'secondary',
  in_progress: 'default',
  completed: 'outline',
  cancelled: 'destructive',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Tertunda',
  in_progress: 'Sedang Berlangsung',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export function TaskStatusBadge({ status }: TaskStatusBadgeProps) {
  const { colors } = useTheme();
  const label = STATUS_LABELS[status] ?? status;
  const variant = STATUS_VARIANTS[status] ?? 'default';

  return (
    <Badge variant={variant}>
      {label}
    </Badge>
  );
}

type TaskPriorityBadgeProps = {
  priority: string;
};

const PRIORITY_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  low: 'secondary',
  medium: 'default',
  high: 'destructive',
};

const PRIORITY_LABELS: Record<string, string> = {
  low: 'Rendah',
  medium: 'Sedang',
  high: 'Tinggi',
};

export function TaskPriorityBadge({ priority }: TaskPriorityBadgeProps) {
  const { colors } = useTheme();
  const label = PRIORITY_LABELS[priority] ?? priority;
  const variant = PRIORITY_VARIANTS[priority] ?? 'default';

  return (
    <Badge variant={variant}>
      {label}
    </Badge>
  );
}

const styles = StyleSheet.create({});
