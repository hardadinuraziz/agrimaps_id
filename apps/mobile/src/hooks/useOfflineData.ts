import { useState, useEffect, useCallback } from 'react';
import { farmRepository, fieldRepository } from '../services/repositories';
import type { OfflineFarm, OfflineField } from '../types/offline';

export function useOfflineFarms(organizationId: string | null) {
  const [farms, setFarms] = useState<OfflineFarm[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    if (!organizationId) {
      setFarms([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await farmRepository.getAll(organizationId);
      setFarms(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load farms'));
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    load();
  }, [load]);

  return {
    farms,
    loading,
    error,
    refetch: load,
    upsertFarm: (farm: OfflineFarm) => farmRepository.upsert(farm),
    deleteFarm: (id: string) => farmRepository.softDelete(id),
  };
}

export function useOfflineFields(farmId: string | null) {
  const [fields, setFields] = useState<OfflineField[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    if (!farmId) {
      setFields([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fieldRepository.getAll(farmId);
      setFields(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load fields'));
    } finally {
      setLoading(false);
    }
  }, [farmId]);

  useEffect(() => {
    load();
  }, [load]);

  return {
    fields,
    loading,
    error,
    refetch: load,
    upsertField: (field: OfflineField) => fieldRepository.upsert(field),
    deleteField: (id: string) => fieldRepository.softDelete(id),
  };
}
