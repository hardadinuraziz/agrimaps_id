import React from 'react';
import {
  Image,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

type PhotoPreviewProps = {
  uri: string;
  onDelete?: () => void;
  onPress?: () => void;
  style?: any;
  imageStyle?: any;
  showDelete?: boolean;
};

export function PhotoPreview({
  uri,
  onDelete,
  onPress,
  style,
  imageStyle,
  showDelete = true,
}: PhotoPreviewProps) {
  const { colors } = useTheme();

  const styles = StyleSheet.create({
    container: {
      position: 'relative',
      width: 100,
      height: 100,
      borderRadius: 8,
      overflow: 'hidden',
      backgroundColor: colors.secondary,
    },
    image: {
      width: '100%',
      height: '100%',
    },
    deleteButton: {
      position: 'absolute',
      top: 4,
      right: 4,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: 'rgba(0,0,0,0.6)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    deleteText: {
      color: '#fff',
      fontSize: 14,
      fontWeight: '700',
    },
  });

  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        <Image
          source={{ uri }}
          style={[styles.image, imageStyle]}
          resizeMode="cover"
        />
      </TouchableOpacity>
      {showDelete && onDelete && (
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={onDelete}
          activeOpacity={0.7}
          hitSlop={{ top: 10, left: 10, bottom: 10, right: 10 }}
        >
          <Text style={styles.deleteText}>✕</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
