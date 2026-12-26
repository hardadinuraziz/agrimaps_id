import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

type NotificationBadgeProps = {
  count: number;
  style?: any;
};

export function NotificationBadge({ count, style }: NotificationBadgeProps) {
  const { colors } = useTheme();
  if (count <= 0) return null;
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: colors.destructive },
        style,
      ]}
    >
      <Text style={[styles.text, { color: colors.destructiveForeground }]}>
        {count > 99 ? '99+' : count}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
});
