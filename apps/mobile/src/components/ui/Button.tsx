import React from 'react';
import { Pressable, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

type ButtonVariant = 'default' | 'secondary' | 'destructive' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

type ButtonProps = {
  children: React.ReactNode;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  style?: any;
};

export function Button({
  children,
  onPress,
  variant = 'default',
  size = 'md',
  disabled,
  loading,
  style,
}: ButtonProps) {
  const { colors } = useTheme();

  const bgMap: Record<ButtonVariant, string> = {
    default: colors.primary,
    secondary: colors.secondary,
    destructive: colors.destructive,
    outline: 'transparent',
    ghost: 'transparent',
  };
  const fgMap: Record<ButtonVariant, string> = {
    default: colors.primaryForeground,
    secondary: colors.secondaryForeground,
    destructive: colors.destructiveForeground,
    outline: colors.foreground,
    ghost: colors.foreground,
  };
  const paddingMap: Record<ButtonSize, number> = { sm: 8, md: 12, lg: 16 };
  const fontMap: Record<ButtonSize, number> = { sm: 14, md: 16, lg: 18 };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bgMap[variant],
          paddingVertical: paddingMap[size],
          paddingHorizontal: paddingMap[size] * 1.5,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fgMap[variant]} />
      ) : (
        <Text style={{ color: fgMap[variant], fontSize: fontMap[size], fontWeight: '600' }}>
          {children}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
});
