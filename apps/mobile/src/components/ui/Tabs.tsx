import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';

const { width: screenWidth } = Dimensions.get('window');

export type TabsProps = {
  items: Array<{ key: string; label: string }>;
  activeKey: string;
  onChange: (key: string) => void;
  style?: any;
};

export function Tabs({ items, activeKey, onChange, style }: TabsProps) {
  const { colors } = useTheme();
  const tabWidth = screenWidth / items.length;

  const tabStyles = StyleSheet.create({
    container: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    tab: {
      height: 48,
      justifyContent: 'center',
      alignItems: 'center',
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
    },
    tabActive: {
      borderBottomColor: colors.primary,
    },
    tabLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.mutedForeground,
    },
    tabLabelActive: {
      color: colors.primary,
    },
    indicator: {
      position: 'absolute',
      bottom: 0,
      height: 2,
      backgroundColor: colors.primary,
    },
  });

  return (
    <View style={[tabStyles.container, style]}>
      {items.map((item) => {
        const isActive = item.key === activeKey;
        return (
          <TouchableOpacity
            key={item.key}
            style={[
              tabStyles.tab,
              { width: tabWidth },
              isActive && tabStyles.tabActive,
            ]}
            onPress={() => onChange(item.key)}
            activeOpacity={0.7}
          >
            <Text style={[tabStyles.tabLabel, isActive && tabStyles.tabLabelActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
      <View
        style={[
          tabStyles.indicator,
          {
            width: tabWidth,
            left: items.findIndex((i) => i.key === activeKey) * tabWidth,
            backgroundColor: colors.primary,
          },
        ]}
      />
    </View>
  );
}
