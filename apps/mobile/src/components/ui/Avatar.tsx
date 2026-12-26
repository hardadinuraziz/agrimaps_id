import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import type { RadiusScale } from '../../theme/tokens';

export type AvatarProps = {
  source?: { uri: string } | number;
  size?: number;
  radius?: RadiusScale;
  style?: any;
};

export function Avatar({ source, size = 40, radius: radiusKey = 'md', style }: AvatarProps) {
  const { colors, radius } = useTheme();
  return (
    <View style={[
      styles.container,
      { width: size, height: size, borderRadius: radius[radiusKey], backgroundColor: colors.secondary },
      style,
    ]}>
      {source ? (
        <Image
          source={source}
          style={styles.image}
          resizeMode="cover"
        />
      ) : (
        <Text style={styles.initialText}>?</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  initialText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '600',
  },
});
