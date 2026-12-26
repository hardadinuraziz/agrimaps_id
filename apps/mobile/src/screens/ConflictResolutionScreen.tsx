import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Separator } from '../components/ui/Separator';
import { conflictRepository } from '../services/repositories';

type ConflictItem = {
  id: string;
  operationId: string;
  entityType: string;
  entityId: string;
  localData: string;
  serverData: string;
  resolutionStatus: string;
  resolutionAction?: string;
  resolvedAt: string | null;
  createdAt: string;
  organizationId: string;
};

type Props = { navigation: any };

export default function ConflictResolutionScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [orgId, setOrgId] = useState<string>('');

  useEffect(() => {
    const load = async () => {
      // In a real app, orgId comes from auth context. For now use a default.
      const id = 'org_1';
      setOrgId(id);
      const items = await conflictRepository.getPending(id);
      setConflicts(items);
      setLoading(false);
    };
    load();
  }, []);

  const handleResolve = async (conflictId: string, action: 'keep_local' | 'overwrite_server') => {
    await conflictRepository.resolve(conflictId, action);
    const updated = await conflictRepository.getPending(orgId);
    setConflicts(updated);
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (conflicts.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Card style={styles.emptyCard}>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Tidak ada konflik</Text>
          <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>Semua data telah tersinkronisasi.</Text>
        </Card>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.foreground }]}>Konflik Sinkronisasi</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>Pilih versi yang akan disimpan untuk setiap item yang bermasalah.</Text>
      <Separator style={styles.separator} />
      <FlatList
        data={conflicts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <Text style={[styles.entityLabel, { color: colors.foreground }]}>
              {item.entityType} #{item.entityId}
            </Text>
            <View style={styles.dataRow}>
              <View style={styles.dataColumn}>
                <Text style={[styles.label, { color: colors.mutedForeground }]}>Lokal</Text>
                <Text style={[styles.value, { color: colors.foreground }]}>
                  {item.localData.slice(0, 100)}{item.localData.length > 100 ? '…' : ''}
                </Text>
              </View>
              <View style={styles.dataColumn}>
                <Text style={[styles.label, { color: colors.mutedForeground }]}>Server</Text>
                <Text style={[styles.value, { color: colors.foreground }]}>
                  {item.serverData.slice(0, 100)}{item.serverData.length > 100 ? '…' : ''}
                </Text>
              </View>
            </View>
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.actionButton, { borderColor: colors.primary }]}
                onPress={() => handleResolve(item.id, 'keep_local')}
                activeOpacity={0.7}
              >
                <Text style={[styles.actionText, { color: colors.primary }]}>Simpan Lokal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, { borderColor: colors.destructive }]}
                onPress={() => handleResolve(item.id, 'overwrite_server')}
                activeOpacity={0.7}
              >
                <Text style={[styles.actionText, { color: colors.destructive }]}>Terima Server</Text>
              </TouchableOpacity>
            </View>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  separator: {
    marginBottom: 12,
  },
  card: {
    marginBottom: 12,
  },
  entityLabel: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  dataRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  dataColumn: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    marginBottom: 4,
  },
  value: {
    fontSize: 13,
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
