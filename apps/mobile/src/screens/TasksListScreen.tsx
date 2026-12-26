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
import { taskRepository } from '../services/repositories';
import type { OfflineTask, TaskListItem } from '../types/offline';
import { TaskCard } from '../components/ui/TaskCard';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { Button } from '../components/ui/Button';
import { useTheme } from '../theme/ThemeProvider';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function TasksListScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [tasks, setTasks] = useState<OfflineTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await taskRepository.getAll();
      setTasks(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = () => {
    navigation.navigate('TaskForm');
  };

  const handlePress = (item: TaskListItem) => {
    navigation.navigate('TaskDetail', { taskId: item.id });
  };

  const renderItem = ({ item }: { item: OfflineTask }) => {
    const listItem: TaskListItem = {
      id: item.id,
      title: item.title,
      description: item.description,
      fieldId: item.fieldId,
      workerId: item.workerId,
      status: item.status,
      priority: item.priority,
      dueDate: item.dueDate,
      syncStatus: item.syncStatus,
    };
    return (
      <TaskCard
        item={listItem}
        onPress={handlePress}
      />
    );
  };

  if (loading) {
    return <LoadingState message="Memuat tugas..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (tasks.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <EmptyState message="Belum ada tugas terdaftar" />
        <Button onPress={handleAdd} style={styles.addButton}>
          Buat Tugas
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Daftar Tugas</Text>
        <Button variant="ghost" onPress={handleAdd} style={styles.addButton}>
          Buat Tugas
        </Button>
      </View>
      <FlatList
        data={tasks}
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
