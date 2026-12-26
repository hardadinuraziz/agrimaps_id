import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

export type SeparatorProps = {
  orientation?: 'horizontal' | 'vertical';
  className?: string;
  style?: any;
};

export function Separator({ orientation = 'horizontal', style }: SeparatorProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.base,
        orientation === 'vertical' ? styles.vertical : styles.horizontal,
        { backgroundColor: colors.border },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: {},
  horizontal: {
    height: 1,
    width: '100%',
  },
  vertical: {
    width: 1,
    height: '100%',
  },
});
