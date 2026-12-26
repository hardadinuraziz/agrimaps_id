import {
  equipmentRepository,
  equipmentMaintenanceRepository,
  equipmentUsageLogRepository,
} from './repositories';
import type {
  OfflineEquipment,
  OfflineEquipmentMaintenance,
  OfflineEquipmentUsageLog,
  EquipmentFormInput,
  MaintenanceFormInput,
  UsageLogFormInput,
  EquipmentType,
  EquipmentStatus,
  EquipmentCondition,
  MaintenanceType,
} from '../types/offline';
import { formatMoney } from './finance';

export { formatMoney };

/**
 * Seeds default equipment for an organization if none exist.
 */
export async function seedDefaultEquipment(
  organizationId: string,
): Promise<void> {
  const existing = await equipmentRepository.getAll(organizationId);
  if (existing.length > 0) return;

  const now = new Date().toISOString();
  const defaultEquipment: Array<Omit<EquipmentFormInput, 'name' | 'equipmentCode'> & { name: string; equipmentCode: string }> = [
    { name: 'Traktor Utama', equipmentCode: 'TRC-001', type: 'tractor', category: 'machinery', brand: 'John Deere', model: '5075E', status: 'active', conditionRating: 'good' },
    { name: 'Mesin Panen Gabah', equipmentCode: 'HRV-001', type: 'harvester', category: 'machinery', brand: 'Kubota', model: 'DC-68', status: 'active', conditionRating: 'good' },
    { name: 'Pompa Air Pemirsa', equipmentCode: 'PMP-001', type: 'pump', category: 'machinery', brand: 'Honda', model: 'WB20XT', status: 'active', conditionRating: 'excellent' },
    { name: 'Muat Angkut', equipmentCode: 'TRK-001', type: 'truck', category: 'machinery', brand: 'Isuzu', model: 'NQR', status: 'active', conditionRating: 'fair' },
    { name: 'Pemiram Pestisida', equipmentCode: 'SPR-001', type: 'sprayer', category: 'machinery', brand: 'Solo', model: '401', status: 'active', conditionRating: 'good' },
  ];

  for (const eq of defaultEquipment) {
    await equipmentRepository.create(
      {
        name: eq.name,
        equipmentCode: eq.equipmentCode,
        type: eq.type,
        category: eq.category,
        brand: eq.brand,
        model: eq.model,
        serialNumber: eq.serialNumber,
        purchaseDate: eq.purchaseDate,
        purchasePriceCents: eq.purchasePriceCents,
        currency: eq.currency,
        status: eq.status,
        conditionRating: eq.conditionRating,
        location: eq.location,
        assignedWorkerId: eq.assignedWorkerId,
        assignedFieldId: eq.assignedFieldId,
      },
      organizationId,
    );
  }
}

/**
 * Gets all equipment for an organization.
 */
export async function getEquipment(
  organizationId: string,
): Promise<OfflineEquipment[]> {
  return equipmentRepository.getAll(organizationId);
}

/**
 * Gets equipment by status.
 */
export async function getEquipmentByStatus(
  status: EquipmentStatus,
  organizationId: string,
): Promise<OfflineEquipment[]> {
  return equipmentRepository.getByStatus(status, organizationId);
}

/**
 * Gets equipment by ID.
 */
export async function getEquipmentById(id: string): Promise<OfflineEquipment | null> {
  return equipmentRepository.getById(id);
}

/**
 * Creates a new equipment record.
 */
export async function createEquipment(
  input: EquipmentFormInput,
  organizationId: string,
): Promise<string> {
  return equipmentRepository.create(input, organizationId);
}

/**
 * Soft-deletes equipment.
 */
export async function deleteEquipment(id: string): Promise<void> {
  await equipmentRepository.softDelete(id);
}

/**
 * Marks equipment as synced with the server.
 */
export async function markEquipmentSynced(id: string, version: number): Promise<void> {
  await equipmentRepository.markSynced(id, version);
}

/**
 * Assigns a worker to equipment.
 */
export async function assignWorkerToEquipment(
  equipmentId: string,
  workerId: string | null,
): Promise<void> {
  await equipmentRepository.assignWorker(equipmentId, workerId);
}

/**
 * Gets all maintenance records for an organization.
 */
export async function getEquipmentMaintenance(
  organizationId: string,
): Promise<OfflineEquipmentMaintenance[]> {
  return equipmentMaintenanceRepository.getAll(organizationId);
}

/**
 * Gets maintenance records for specific equipment.
 */
export async function getMaintenanceByEquipment(
  equipmentId: string,
): Promise<OfflineEquipmentMaintenance[]> {
  return equipmentMaintenanceRepository.getByEquipment(equipmentId);
}

/**
 * Creates a maintenance record.
 */
export async function createMaintenanceRecord(
  input: MaintenanceFormInput,
  organizationId: string,
): Promise<string> {
  return equipmentMaintenanceRepository.create(input, organizationId);
}

/**
 * Gets upcoming maintenance (due soon or overdue).
 */
export async function getUpcomingMaintenance(
  organizationId: string,
): Promise<OfflineEquipmentMaintenance[]> {
  return equipmentMaintenanceRepository.getUpcomingMaintenance(organizationId);
}

/**
 * Marks maintenance record as synced.
 */
export async function markMaintenanceSynced(id: string, version: number): Promise<void> {
  await equipmentMaintenanceRepository.markSynced(id, version);
}

/**
 * Gets all usage logs for an organization.
 */
export async function getEquipmentUsageLogs(
  organizationId: string,
): Promise<OfflineEquipmentUsageLog[]> {
  return equipmentUsageLogRepository.getAll(organizationId);
}

/**
 * Gets usage logs for specific equipment.
 */
export async function getUsageLogsByEquipment(
  equipmentId: string,
): Promise<OfflineEquipmentUsageLog[]> {
  return equipmentUsageLogRepository.getByEquipment(equipmentId);
}

/**
 * Creates a usage log entry.
 */
export async function createUsageLog(
  input: UsageLogFormInput,
  organizationId: string,
): Promise<string> {
  return equipmentUsageLogRepository.create(input, organizationId);
}

/**
 * Gets total hours used for equipment.
 */
export async function getTotalHoursUsed(equipmentId: string): Promise<number> {
  return equipmentUsageLogRepository.getTotalHours(equipmentId);
}

/**
 * Marks usage log as synced.
 */
export async function markUsageLogSynced(id: string, version: number): Promise<void> {
  await equipmentUsageLogRepository.markSynced(id, version);
}

/**
 * Formats equipment status with Indonesian label.
 */
export function formatEquipmentStatus(status: EquipmentStatus): string {
  const labels: Record<EquipmentStatus, string> = {
    active: 'Aktif',
    maintenance: 'Perawatan',
    repair: 'Perbaikan',
    inactive: 'Tidak Aktif',
    retired: 'Cuti',
  };
  return labels[status];
}

/**
 * Formats equipment condition with Indonesian label.
 */
export function formatEquipmentCondition(condition: EquipmentCondition): string {
  const labels: Record<EquipmentCondition, string> = {
    excellent: 'Baik Sekali',
    good: 'Baik',
    fair: 'Cukup',
    poor: 'Buruk',
  };
  return labels[condition];
}

/**
 * Formats equipment type with Indonesian label.
 */
export function formatEquipmentType(type: EquipmentType): string {
  const labels: Record<EquipmentType, string> = {
    tractor: 'Traktor',
    harvester: 'Mesin Panen',
    planter: 'Mesin Tanam',
    sprayer: 'Pemiram',
    pump: 'Pompa Air',
    truck: 'Muat Angkut',
    tool: 'Alat Tangan',
    other: 'Lainnya',
  };
  return labels[type];
}
