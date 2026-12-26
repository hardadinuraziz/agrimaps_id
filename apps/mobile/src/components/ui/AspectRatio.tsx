import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

export type AspectRatioProps = {
  ratio: number;
  style?: any;
  children: React.ReactNode;
};

export function AspectRatio({ ratio, style, children }: AspectRatioProps) {
  return (
    <View
      style={[
        styles.base,
        { aspectRatio: ratio },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
});
