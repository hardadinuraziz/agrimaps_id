import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { workerRepository } from '../services/repositories';
import { getOrgId } from '../services/syncEngine';
import type { OfflineWorker, WorkerListItem } from '../types/offline';
import { WorkerCard } from '../components/ui/WorkerCard';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { Button } from '../components/ui/Button';
import { useTheme } from '../theme/ThemeProvider';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function WorkersListScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [workers, setWorkers] = useState<OfflineWorker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const orgId = await getOrgId();
      setOrganizationId(orgId);
      if (!orgId) {
        setWorkers([]);
        setLoading(false);
        return;
      }
      const data = await workerRepository.getAll(orgId);
      setWorkers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = () => {
    navigation.navigate('WorkerForm');
  };

  const handlePress = (item: WorkerListItem) => {
    navigation.navigate('WorkerDetail', { workerId: item.id });
  };

  const renderItem = ({ item }: { item: OfflineWorker }) => {
    const listItem: WorkerListItem = {
      id: item.id,
      name: item.name,
      role: item.role,
      phone: item.phone,
      status: item.status,
      syncStatus: item.syncStatus,
    };
    return (
      <WorkerCard
        item={listItem}
        onPress={handlePress}
      />
    );
  };

  if (loading) {
    return <LoadingState message="Memuat pekerja..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (workers.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <EmptyState message="Belum ada pekerja terdaftar" />
        <Button onPress={handleAdd} style={styles.addButton}>
          Tambah Pekerja
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Daftar Pekerja</Text>
        <Button variant="ghost" onPress={handleAdd} style={styles.addButton}>
          Tambah
        </Button>
      </View>
      <FlatList
        data={workers}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  addButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
});
