import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing, animation } from '../../theme/tokens';

const { height: screenHeight } = Dimensions.get('window');

export type SheetProps = {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  handleHeight?: number;
  style?: any;
};

export function Sheet({ isOpen, onClose, children, handleHeight = 40, style }: SheetProps) {
  const { colors } = useTheme();
  const [translateY] = useState(new Animated.Value(isOpen ? 0 : screenHeight));

  const close = useCallback(() => {
    Animated.timing(translateY, {
      toValue: screenHeight,
      duration: animation.normal,
      useNativeDriver: true,
    }).start(() => onClose());
  }, [translateY, onClose]);

  if (!isOpen) return null;

  const sheetStyles = StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.4)',
      justifyContent: 'flex-end',
    },
    closeArea: {
      ...StyleSheet.absoluteFillObject,
    },
    bottomSheet: {
      borderWidth: 0,
      paddingBottom: spacing[4],
    },
    handle: {
      paddingVertical: spacing[2],
      alignItems: 'center',
    },
    handleBar: {
      width: 40,
      height: 4,
      backgroundColor: '#cbd5e1',
      borderRadius: radius.full,
    },
    content: {
      paddingHorizontal: spacing[4],
      paddingTop: spacing[2],
    },
    closeButton: {
      paddingVertical: spacing[3],
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    closeText: {
      color: colors.primary,
      fontSize: 16,
      fontWeight: '600',
    },
  });

  return (
    <View style={sheetStyles.overlay}>
      <TouchableOpacity
        style={sheetStyles.closeArea}
        onPress={close}
        activeOpacity={0.7}
      />
      <Animated.View
        style={[
          sheetStyles.bottomSheet,
          { backgroundColor: colors.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
          { transform: [{ translateY }] },
          style,
        ]}
        pointerEvents="box-none"
      >
        <View style={sheetStyles.handle}>
          <View style={sheetStyles.handleBar} />
        </View>
        <View style={sheetStyles.content}>{children}</View>
        <TouchableOpacity
          style={sheetStyles.closeButton}
          onPress={close}
          activeOpacity={0.7}
        >
          <Text style={sheetStyles.closeText}>Tutup</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}
