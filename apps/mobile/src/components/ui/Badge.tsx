import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline';

type BadgeProps = {
  children: React.ReactNode;
  variant?: BadgeVariant;
  style?: any;
};

export function Badge({ children, variant = 'default', style }: BadgeProps) {
  const { colors } = useTheme();
  const bgMap: Record<BadgeVariant, string> = {
    default: colors.primary,
    secondary: colors.secondary,
    destructive: colors.destructive,
    outline: 'transparent',
  };
  const fgMap: Record<BadgeVariant, string> = {
    default: colors.primaryForeground,
    secondary: colors.secondaryForeground,
    destructive: colors.destructiveForeground,
    outline: colors.foreground,
  };
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: bgMap[variant], borderColor: colors.border },
        variant === 'outline' && { borderWidth: 1 },
        style,
      ]}
    >
      <Text style={{ color: fgMap[variant], fontSize: 12, fontWeight: '600' }}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
});
