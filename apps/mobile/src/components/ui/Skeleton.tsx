import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import type { TypographyScale } from '../../theme/tokens';

export type SkeletonProps = {
  width?: number | string;
  height?: number;
  radius?: keyof typeof import('../../theme/tokens').radius;
  style?: any;
};

export function Skeleton({ width = '100%', height = 16, style }: SkeletonProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.base,
        { width, height, backgroundColor: colors.muted, borderRadius: 8 },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
});
