import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

type ConflictItem = {
  id: string;
  entityType: 'farm' | 'field' | 'observation';
  entityId: string;
  localData: string;
  serverData: string;
};

type Props = {
  conflicts: ConflictItem[];
  onResolve: (id: string, resolution: 'keep_local' | 'overwrite_server') => void;
  onClose: () => void;
};

export function ConflictResolution({
  conflicts,
  onResolve,
  onClose,
}: Props) {
  const { colors } = useTheme();

  const styles = StyleSheet.create({
    modal: {
      flex: 1,
      padding: 16,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
    },
    title: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.foreground,
    },
    subtitle: {
      fontSize: 13,
      color: colors.mutedForeground,
      marginBottom: 4,
    },
    closeButton: {
      padding: 4,
    },
    closeText: {
      fontSize: 13,
      color: colors.mutedForeground,
    },
    content: {
      flex: 1,
    },
    card: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 12,
      marginBottom: 12,
      backgroundColor: colors.card,
    },
    entityType: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.foreground,
      marginBottom: 8,
    },
    dataRow: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 12,
    },
    dataColumn: {
      flex: 1,
    },
    label: {
      fontSize: 11,
      color: colors.mutedForeground,
      marginBottom: 4,
    },
    value: {
      fontSize: 13,
      fontWeight: '500',
      color: colors.foreground,
    },
    actions: {
      flexDirection: 'row',
      gap: 8,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 8,
      borderWidth: 1,
      borderRadius: 6,
      alignItems: 'center',
    },
    actionText: {
      fontSize: 12,
      fontWeight: '600',
    },
  });

  return (
    <View style={[styles.modal, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Konflik Sinkronisasi</Text>
        <Text style={styles.subtitle}>
          Beberapa data lokal berbeda dengan server. Pilih versi yang akan disimpan.
        </Text>
        <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.7}>
          <Text style={styles.closeText}>Tutup</Text>
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.content}>
        {conflicts.map((c) => (
          <View key={c.id} style={styles.card}>
            <Text style={styles.entityType}>
              {c.entityType} #{c.entityId}
            </Text>
            <View style={styles.dataRow}>
              <View style={styles.dataColumn}>
                <Text style={styles.label}>Lokal</Text>
                <Text style={styles.value}>{c.localData}</Text>
              </View>
              <View style={styles.dataColumn}>
                <Text style={styles.label}>Server</Text>
                <Text style={styles.value}>{c.serverData}</Text>
              </View>
            </View>
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.actionButton, { borderColor: colors.primary }]}
                onPress={() => onResolve(c.id, 'keep_local')}
                activeOpacity={0.7}
              >
                <Text style={[styles.actionText, { color: colors.primary }]}>
                  Simpan Lokal
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, { borderColor: colors.destructive }]}
                onPress={() => onResolve(c.id, 'overwrite_server')}
                activeOpacity={0.7}
              >
                <Text style={[styles.actionText, { color: colors.destructive }]}>
                  Terima Server
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
