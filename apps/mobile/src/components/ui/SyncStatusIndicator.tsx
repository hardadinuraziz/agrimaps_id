import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

type Props = {
  status: 'idle' | 'syncing' | 'error' | 'offline';
  pendingCount: number;
  lastError: string | null;
  onRetry?: () => void;
  lastSyncAt: number | null;
};

export function SyncStatusIndicator({
  status,
  pendingCount,
  lastError,
  onRetry,
  lastSyncAt,
}: Props) {
  const { colors } = useTheme();

  if (status === 'idle' && pendingCount === 0) {
    return null;
  }

  const isSyncing = status === 'syncing';
  const hasError = status === 'error';
  const showRetry = hasError && !!onRetry;

  const statusText = isSyncing
    ? 'Menyinkronkan...'
    : hasError
      ? 'Sinkronisasi gagal'
      : `${pendingCount} antrian tertunda`;

  const styles = StyleSheet.create({
    container: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    icon: {
      fontSize: 14,
    },
    text: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.foreground,
    },
    badge: {
      fontSize: 10,
      fontWeight: '700',
      paddingHorizontal: 4,
      paddingVertical: 1,
      borderRadius: 4,
      backgroundColor: colors.border,
      color: '#333',
    },
    retryButton: {
      marginTop: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderWidth: 1,
      borderRadius: 4,
      alignItems: 'center',
    },
    retryText: {
      fontSize: 11,
      fontWeight: '600',
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {isSyncing ? (
          <ActivityIndicator size="small" color={colors.mutedForeground} />
        ) : hasError ? (
          <Text style={[styles.icon, { color: colors.destructive }]}>⚠</Text>
        ) : (
          <Text style={[styles.icon, { color: colors.mutedForeground }]}>↻</Text>
        )}
        <Text style={styles.text}>{statusText}</Text>
        {pendingCount > 0 && (
          <Text style={styles.badge}>{pendingCount}</Text>
        )}
      </View>
      {showRetry && lastError && (
        <TouchableOpacity
          style={styles.retryButton}
          onPress={onRetry}
          activeOpacity={0.7}
        >
          <Text style={[styles.retryText, { color: colors.primary }]}>
            Coba lagi ({lastError})
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
