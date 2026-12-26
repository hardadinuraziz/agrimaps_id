import { openDatabase, querySql, mutateSql } from './database';
import type {
  OfflineFarm,
  OfflineField,
  OfflineObservation,
  OfflineWorker,
  OfflineTask,
  OfflineAttendance,
  OfflineNotification,
  OfflineNotificationPreference,
  OfflineFinancialCategory,
  OfflineFinancialTransaction,
  OfflineFinancialBudget,
  MarketCommodity,
  MarketPrice,
  PriceAlert,
  WorkerFormInput,
  TaskFormInput,
  NotificationFormInput,
  FinancialCategoryFormInput,
  FinancialTransactionFormInput,
  FinancialBudgetFormInput,
  MarketPriceFormInput,
  PriceAlertFormInput,
  OfflineEquipment,
  OfflineEquipmentMaintenance,
  OfflineEquipmentUsageLog,
  EquipmentFormInput,
  MaintenanceFormInput,
  UsageLogFormInput,
  EquipmentStatus,
  OfflineSatelliteObservation,
  OfflineAIPrediction,
  OfflineCropCycle,
  OfflineFarmActivity,
  OfflineHarvest,
  SatelliteObservationFormInput,
  AIPredictionFormInput,
  CropCycleFormInput,
  FarmActivityFormInput,
  HarvestFormInput,
  OfflineBillingPlan,
  OfflineSubscription,
  OfflinePaymentMethod,
  OfflineInvoice,
  OfflineInvoiceLineItem,
  BillingPlanFormInput,
  SubscriptionFormInput,
  PaymentMethodFormInput,
  InvoiceFormInput,
  InvoiceLineItemFormInput,
  SubscriptionStatus,
  InvoiceStatus,
} from '../types/offline';

/**
 * Repository for farms. Provides offline-first CRUD with sync status tracking.
 * The backend remains the source of truth; this layer caches reads and queues writes.
 */
export class FarmRepository {
  private static mapRow(row: Record<string, unknown>): OfflineFarm {
    return {
      id: row.id as string,
      name: row.name as string,
      organizationId: row.organization_id as string,
      areaHectares:
        row.area_hectares !== null
          ? Number(row.area_hectares)
          : null,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineFarm['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineFarm[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM farms WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY updated_at DESC`,
      [organizationId],
    );
    return rows.map(FarmRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineFarm | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM farms WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return FarmRepository.mapRow(rows[0]);
  }

  async upsert(farm: OfflineFarm): Promise<void> {
    const database = await openDatabase();
    const existing = await this.getById(farm.id);
    if (existing) {
      await mutateSql(
        database,
        `UPDATE farms SET
          name = ?, organization_id = ?, area_hectares = ?,
          updated_at = ?, sync_status = ?, sync_version = ?
        WHERE id = ?`,
        [
          farm.name,
          farm.organizationId,
          farm.areaHectares ?? null,
          farm.updatedAt ?? new Date().toISOString(),
          farm.syncStatus,
          farm.syncVersion,
          farm.id,
        ],
      );
    } else {
      await mutateSql(
        database,
        `INSERT INTO farms
          (id, name, organization_id, area_hectares, created_at, updated_at, sync_status, sync_version)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          farm.id,
          farm.name,
          farm.organizationId,
          farm.areaHectares ?? null,
          farm.createdAt ?? new Date().toISOString(),
          farm.updatedAt ?? new Date().toISOString(),
          farm.syncStatus,
          farm.syncVersion,
        ],
      );
    }
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE farms SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE farms SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }

  async markConflict(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE farms SET sync_status = 'conflict' WHERE id = ?`,
      [id],
    );
  }
}

/**
 * Repository for fields. Offline-first CRUD with GeoJSON boundary storage.
 */
export class FieldRepository {
  private static mapRow(row: Record<string, unknown>): OfflineField {
    return {
      id: row.id as string,
      farmId: row.farm_id as string,
      name: row.name as string,
      boundary: (row.boundary as string) ?? null,
      areaHectares:
        row.area_hectares !== null ? Number(row.area_hectares) : null,
      cropType: (row.crop_type as string) ?? null,
      status: (row.status as string) ?? null,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineField['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(farmId?: string): Promise<OfflineField[]> {
    const database = await openDatabase();
    if (farmId) {
      const rows = await querySql(
        database,
        `SELECT * FROM fields WHERE farm_id = ? AND (deleted_at IS NULL OR deleted_at = '')
         ORDER BY updated_at DESC`,
        [farmId],
      );
      return rows.map(FieldRepository.mapRow);
    }
    const rows = await querySql(
      database,
      `SELECT * FROM fields WHERE (deleted_at IS NULL OR deleted_at = '')
       ORDER BY updated_at DESC`,
    );
    return rows.map(FieldRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineField | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM fields WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return FieldRepository.mapRow(rows[0]);
  }

  async upsert(field: OfflineField): Promise<void> {
    const database = await openDatabase();
    const existing = await this.getById(field.id);
    if (existing) {
      await mutateSql(
        database,
        `UPDATE fields SET
          farm_id = ?, name = ?, boundary = ?, area_hectares = ?,
          crop_type = ?, status = ?, updated_at = ?,
          sync_status = ?, sync_version = ?
        WHERE id = ?`,
        [
          field.farmId,
          field.name,
          field.boundary ?? null,
          field.areaHectares ?? null,
          field.cropType ?? null,
          field.status ?? null,
          field.updatedAt ?? new Date().toISOString(),
          field.syncStatus,
          field.syncVersion,
          field.id,
        ],
      );
    } else {
      await mutateSql(
        database,
        `INSERT INTO fields
          (id, farm_id, name, boundary, area_hectares, crop_type, status, created_at, updated_at, sync_status, sync_version)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          field.id,
          field.farmId,
          field.name,
          field.boundary ?? null,
          field.areaHectares ?? null,
          field.cropType ?? null,
          field.status ?? null,
          field.createdAt ?? new Date().toISOString(),
          field.updatedAt ?? new Date().toISOString(),
          field.syncStatus,
          field.syncVersion,
        ],
      );
    }
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE fields SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE fields SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }

  async markConflict(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE fields SET sync_status = 'conflict' WHERE id = ?`,
      [id],
    );
  }
}

/**
 * Repository for field observations (crop health, pest/disease, worker activity).
 */
export class ObservationRepository {
  private static mapRow(row: Record<string, unknown>): OfflineObservation {
    return {
      id: row.id as string,
      fieldId: row.field_id as string,
      observationType: (row.observation_type as OfflineObservation['observationType']) ?? 'crop_health',
      gpsLat:
        row.gps_lat !== null ? Number(row.gps_lat) : null,
      gpsLon:
        row.gps_lon !== null ? Number(row.gps_lon) : null,
      gpsAccuracy:
        row.gps_accuracy !== null ? Number(row.gps_accuracy) : null,
      photoUri: (row.photo_uri as string) ?? null,
      notes: (row.notes as string) ?? null,
      createdAt: (row.created_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineObservation['syncStatus']) ?? 'pending',
    };
  }

  async getAll(fieldId?: string): Promise<OfflineObservation[]> {
    const database = await openDatabase();
    if (fieldId) {
      const rows = await querySql(
        database,
        `SELECT * FROM field_observations WHERE field_id = ? ORDER BY created_at DESC`,
        [fieldId],
      );
      return rows.map(ObservationRepository.mapRow);
    }
    const rows = await querySql(
      database,
      'SELECT * FROM field_observations ORDER BY created_at DESC',
    );
    return rows.map(ObservationRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineObservation | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM field_observations WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return ObservationRepository.mapRow(rows[0]);
  }

  async create(observation: Omit<OfflineObservation, 'id' | 'syncStatus'>): Promise<string> {
    const database = await openDatabase();
    const id = `obs_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await mutateSql(
      database,
      `INSERT INTO field_observations
        (id, field_id, observation_type, gps_lat, gps_lon, gps_accuracy, photo_uri, notes, created_at, sync_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        id,
        observation.fieldId,
        observation.observationType,
        observation.gpsLat ?? null,
        observation.gpsLon ?? null,
        observation.gpsAccuracy ?? null,
        observation.photoUri ?? null,
        observation.notes ?? null,
        observation.createdAt ?? new Date().toISOString(),
      ],
    );
    return id;
  }

  async markSynced(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE field_observations SET sync_status = 'synced' WHERE id = ?`,
      [id],
    );
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE field_observations SET sync_status = 'deleted' WHERE id = ?`,
      [id],
    );
  }
}

/**
 * Repository for workers. Offline-first CRUD with sync status tracking.
 */
export class WorkerRepository {
  private static mapRow(row: Record<string, unknown>): OfflineWorker {
    return {
      id: row.id as string,
      name: row.name as string,
      role: row.role as string,
      phone: (row.phone as string) ?? null,
      email: (row.email as string) ?? null,
      status: (row.status as OfflineWorker['status']) ?? 'active',
      hireDate: (row.hire_date as string) ?? null,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineWorker['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineWorker[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM workers WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY updated_at DESC`,
      [organizationId],
    );
    return rows.map(WorkerRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineWorker | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM workers WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return WorkerRepository.mapRow(rows[0]);
  }

  async upsert(worker: OfflineWorker): Promise<void> {
    const database = await openDatabase();
    const existing = await this.getById(worker.id);
    if (existing) {
      await mutateSql(
        database,
        `UPDATE workers SET
          name = ?, role = ?, phone = ?, email = ?,
          status = ?, hire_date = ?, updated_at = ?,
          sync_status = ?, sync_version = ?
        WHERE id = ?`,
        [
          worker.name,
          worker.role,
          worker.phone ?? null,
          worker.email ?? null,
          worker.status,
          worker.hireDate ?? null,
          worker.updatedAt ?? new Date().toISOString(),
          worker.syncStatus,
          worker.syncVersion,
          worker.id,
        ],
      );
    } else {
      await mutateSql(
        database,
        `INSERT INTO workers
          (id, name, role, phone, email, status, hire_date, organization_id, created_at, updated_at, sync_status, sync_version)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          worker.id,
          worker.name,
          worker.role,
          worker.phone ?? null,
          worker.email ?? null,
          worker.status,
          worker.hireDate ?? new Date().toISOString(),
          worker.organizationId,
          worker.createdAt ?? new Date().toISOString(),
          worker.updatedAt ?? new Date().toISOString(),
          worker.syncStatus,
          worker.syncVersion,
        ],
      );
    }
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE workers SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE workers SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

/**
 * Repository for tasks. Offline-first CRUD with sync status tracking.
 */
export class TaskRepository {
  private static mapRow(row: Record<string, unknown>): OfflineTask {
    return {
      id: row.id as string,
      title: row.title as string,
      description: (row.description as string) ?? null,
      fieldId: (row.field_id as string) ?? null,
      workerId: (row.worker_id as string) ?? null,
      status: (row.status as OfflineTask['status']) ?? 'pending',
      priority: (row.priority as OfflineTask['priority']) ?? 'medium',
      dueDate: (row.due_date as string) ?? null,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineTask['syncStatus']) ?? 'pending',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId?: string): Promise<OfflineTask[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM tasks WHERE (deleted_at IS NULL OR deleted_at = '')
       ORDER BY updated_at DESC`,
      [],
    );
    return rows.map(TaskRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineTask | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM tasks WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return TaskRepository.mapRow(rows[0]);
  }

  async getByWorker(workerId: string): Promise<OfflineTask[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM tasks WHERE worker_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY updated_at DESC`,
      [workerId],
    );
    return rows.map(TaskRepository.mapRow);
  }

  async upsert(task: OfflineTask): Promise<void> {
    const database = await openDatabase();
    const existing = await this.getById(task.id);
    if (existing) {
      await mutateSql(
        database,
        `UPDATE tasks SET
          title = ?, description = ?, field_id = ?, worker_id = ?,
          status = ?, priority = ?, due_date = ?, updated_at = ?,
          sync_status = ?, sync_version = ?
        WHERE id = ?`,
        [
          task.title,
          task.description ?? null,
          task.fieldId ?? null,
          task.workerId ?? null,
          task.status,
          task.priority,
          task.dueDate ?? null,
          task.updatedAt ?? new Date().toISOString(),
          task.syncStatus,
          task.syncVersion,
          task.id,
        ],
      );
    } else {
      await mutateSql(
        database,
        `INSERT INTO tasks
          (id, title, description, field_id, worker_id, status, priority, due_date, created_at, updated_at, sync_status, sync_version)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          task.id,
          task.title,
          task.description ?? null,
          task.fieldId ?? null,
          task.workerId ?? null,
          task.status,
          task.priority,
          task.dueDate ?? null,
          task.createdAt ?? new Date().toISOString(),
          task.updatedAt ?? new Date().toISOString(),
          task.syncStatus,
          task.syncVersion,
        ],
      );
    }
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE tasks SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE tasks SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

/**
 * Repository for attendance records. Offline-first CRUD with sync status tracking.
 */
export class AttendanceRepository {
  private static mapRow(row: Record<string, unknown>): OfflineAttendance {
    return {
      id: row.id as string,
      workerId: row.worker_id as string,
      checkInTime: (row.check_in_time as string) ?? null,
      checkOutTime: (row.check_out_time as string) ?? null,
      date: row.date as string,
      location: (row.location as string) ?? null,
      syncStatus: (row.sync_status as OfflineAttendance['syncStatus']) ?? 'pending',
    };
  }

  async getAll(workerId?: string): Promise<OfflineAttendance[]> {
    const database = await openDatabase();
    if (workerId) {
      const rows = await querySql(
        database,
        `SELECT * FROM attendance WHERE worker_id = ? ORDER BY date DESC`,
        [workerId],
      );
      return rows.map(AttendanceRepository.mapRow);
    }
    const rows = await querySql(
      database,
      'SELECT * FROM attendance ORDER BY date DESC',
    );
    return rows.map(AttendanceRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineAttendance | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM attendance WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return AttendanceRepository.mapRow(rows[0]);
  }

  async create(attendance: OfflineAttendance): Promise<string> {
    const database = await openDatabase();
    const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await mutateSql(
      database,
      `INSERT INTO attendance
        (id, worker_id, check_in_time, check_out_time, date, location, sync_status)
      VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      [
        id,
        attendance.workerId,
        attendance.checkInTime ?? null,
        attendance.checkOutTime ?? null,
        attendance.date,
        attendance.location ?? null,
      ],
    );
    return id;
  }

  async checkIn(
    workerId: string,
    date: string,
    location?: string | null,
  ): Promise<string> {
    const database = await openDatabase();
    const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await mutateSql(
      database,
      `INSERT INTO attendance
        (id, worker_id, check_in_time, date, location, sync_status)
      VALUES (?, ?, ?, ?, ?, 'pending')`,
      [
        id,
        workerId,
        new Date().toISOString(),
        date,
        location ?? null,
      ],
    );
    return id;
  }

  async checkOut(attendanceId: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE attendance SET check_out_time = ? WHERE id = ?`,
      [new Date().toISOString(), attendanceId],
    );
  }

  async markSynced(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE attendance SET sync_status = 'synced' WHERE id = ?`,
      [id],
    );
  }
}

/**
 * Repository for notifications. Offline-first CRUD with read/unread tracking.
 */
export class NotificationRepository {
  private static mapRow(row: Record<string, unknown>): OfflineNotification {
    return {
      id: row.id as string,
      title: row.title as string,
      body: row.body as string,
      type: (row.type as OfflineNotification['type']) ?? 'system_announcement',
      priority: (row.priority as OfflineNotification['priority']) ?? 'normal',
      data: row.data ? JSON.parse(row.data as string) : null,
      readAt: (row.read_at as string) ?? null,
      deliveredAt: (row.delivered_at as string) ?? null,
      clickedAt: (row.clicked_at as string) ?? null,
      dismissedAt: (row.dismissed_at as string) ?? null,
      scheduledAt: (row.scheduled_at as string) ?? null,
      expiresAt: (row.expires_at as string) ?? null,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineNotification['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineNotification[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM notifications WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY created_at DESC`,
      [organizationId],
    );
    return rows.map(NotificationRepository.mapRow);
  }

  async getUnread(organizationId: string): Promise<OfflineNotification[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM notifications WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '') AND read_at IS NULL
       ORDER BY created_at DESC`,
      [organizationId],
    );
    return rows.map(NotificationRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineNotification | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM notifications WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return NotificationRepository.mapRow(rows[0]);
  }

  async create(notification: Omit<OfflineNotification, 'id' | 'syncStatus' | 'syncVersion'>): Promise<string> {
    const database = await openDatabase();
    const id = `not_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO notifications
        (id, title, body, type, priority, data, organization_id, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        notification.title,
        notification.body,
        notification.type,
        notification.priority,
        notification.data ? JSON.stringify(notification.data) : null,
        notification.organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async markAsRead(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE notifications SET read_at = ?, updated_at = ? WHERE id = ?`,
      [new Date().toISOString(), new Date().toISOString(), id],
    );
  }

  async markAllRead(organizationId: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE notifications SET read_at = ?, updated_at = ? WHERE organization_id = ? AND read_at IS NULL`,
      [new Date().toISOString(), new Date().toISOString(), organizationId],
    );
  }

  async markAsDelivered(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE notifications SET delivered_at = ?, updated_at = ? WHERE id = ?`,
      [new Date().toISOString(), new Date().toISOString(), id],
    );
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE notifications SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE notifications SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }

  async countUnread(organizationId: string): Promise<number> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT COUNT(*) AS cnt FROM notifications WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '') AND read_at IS NULL`,
      [organizationId],
    );
    return Number(rows[0].cnt);
  }
}

/**
 * Repository for notification preferences.
 */
export class NotificationPreferenceRepository {
  private static mapRow(row: Record<string, unknown>): OfflineNotificationPreference {
    return {
      id: row.id as string,
      organizationId: row.organization_id as string,
      userId: row.user_id as string,
      taskAssigned: (row.task_assigned as number) === 1,
      taskReminder: (row.task_reminder as number) === 1,
      taskCompleted: (row.task_completed as number) === 1,
      attendanceReminder: (row.attendance_reminder as number) === 1,
      weatherAlert: (row.weather_alert as number) === 1,
      cropAlert: (row.crop_alert as number) === 1,
      systemAnnouncement: (row.system_announcement as number) === 1,
      syncComplete: (row.sync_complete as number) === 1,
      syncError: (row.sync_error as number) === 1,
      pushEnabled: (row.push_enabled as number) === 1,
      emailEnabled: (row.email_enabled as number) === 1,
      quietHoursStart: (row.quiet_hours_start as string) ?? null,
      quietHoursEnd: (row.quiet_hours_end as string) ?? null,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineNotificationPreference['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getByUser(organizationId: string, userId: string): Promise<OfflineNotificationPreference | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM notification_preferences WHERE organization_id = ? AND user_id = ?',
      [organizationId, userId],
    );
    if (rows.length === 0) return null;
    return NotificationPreferenceRepository.mapRow(rows[0]);
  }

  async upsert(pref: OfflineNotificationPreference): Promise<void> {
    const database = await openDatabase();
    const existing = await this.getByUser(pref.organizationId, pref.userId);
    const now = new Date().toISOString();
    if (existing) {
      await mutateSql(
        database,
        `UPDATE notification_preferences SET
          task_assigned = ?, task_reminder = ?, task_completed = ?,
          attendance_reminder = ?, weather_alert = ?, crop_alert = ?,
          system_announcement = ?, sync_complete = ?, sync_error = ?,
          push_enabled = ?, email_enabled = ?,
          quiet_hours_start = ?, quiet_hours_end = ?,
          updated_at = ?, sync_status = ?, sync_version = ?
        WHERE organization_id = ? AND user_id = ?`,
        [
          pref.taskAssigned ? 1 : 0,
          pref.taskReminder ? 1 : 0,
          pref.taskCompleted ? 1 : 0,
          pref.attendanceReminder ? 1 : 0,
          pref.weatherAlert ? 1 : 0,
          pref.cropAlert ? 1 : 0,
          pref.systemAnnouncement ? 1 : 0,
          pref.syncComplete ? 1 : 0,
          pref.syncError ? 1 : 0,
          pref.pushEnabled ? 1 : 0,
          pref.emailEnabled ? 1 : 0,
          pref.quietHoursStart ?? null,
          pref.quietHoursEnd ?? null,
          now,
          pref.syncStatus,
          pref.syncVersion,
          pref.organizationId,
          pref.userId,
        ],
      );
    } else {
      await mutateSql(
        database,
        `INSERT INTO notification_preferences
          (id, organization_id, user_id, task_assigned, task_reminder, task_completed,
           attendance_reminder, weather_alert, crop_alert, system_announcement,
           sync_complete, sync_error, push_enabled, email_enabled,
           quiet_hours_start, quiet_hours_end, created_at, updated_at, sync_status, sync_version)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          pref.id,
          pref.organizationId,
          pref.userId,
          pref.taskAssigned ? 1 : 0,
          pref.taskReminder ? 1 : 0,
          pref.taskCompleted ? 1 : 0,
          pref.attendanceReminder ? 1 : 0,
          pref.weatherAlert ? 1 : 0,
          pref.cropAlert ? 1 : 0,
          pref.systemAnnouncement ? 1 : 0,
          pref.syncComplete ? 1 : 0,
          pref.syncError ? 1 : 0,
          pref.pushEnabled ? 1 : 0,
          pref.emailEnabled ? 1 : 0,
          pref.quietHoursStart ?? null,
          pref.quietHoursEnd ?? null,
          pref.createdAt ?? now,
          now,
          pref.syncStatus,
          pref.syncVersion,
        ],
      );
    }
  }
}

export const farmRepository = new FarmRepository();
export const fieldRepository = new FieldRepository();
export const observationRepository = new ObservationRepository();
export const workerRepository = new WorkerRepository();
export const taskRepository = new TaskRepository();
export const attendanceRepository = new AttendanceRepository();
export const notificationRepository = new NotificationRepository();
export const notificationPreferenceRepository = new NotificationPreferenceRepository();

/**
 * Repository for financial categories. Offline-first CRUD with sync status tracking.
 */
export class FinancialCategoryRepository {
  private static mapRow(row: Record<string, unknown>): OfflineFinancialCategory {
    return {
      id: row.id as string,
      name: row.name as string,
      type: (row.type as OfflineFinancialCategory['type']) ?? 'expense',
      color: (row.color as string) ?? '#6b7280',
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineFinancialCategory['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineFinancialCategory[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM financial_categories WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY type ASC, name ASC`,
      [organizationId],
    );
    return rows.map(FinancialCategoryRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineFinancialCategory | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM financial_categories WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return FinancialCategoryRepository.mapRow(rows[0]);
  }

  async create(input: FinancialCategoryFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `cat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO financial_categories
        (id, name, type, color, organization_id, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        input.name,
        input.type,
        input.color ?? '#6b7280',
        organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE financial_categories SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE financial_categories SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

/**
 * Repository for financial transactions. Offline-first CRUD with money stored as integer cents.
 */
export class FinancialTransactionRepository {
  private static mapRow(row: Record<string, unknown>): OfflineFinancialTransaction {
    return {
      id: row.id as string,
      categoryId: (row.category_id as string) ?? null,
      type: (row.type as OfflineFinancialTransaction['type']) ?? 'expense',
      amountCents: Number(row.amount_cents) ?? 0,
      currency: (row.currency as string) ?? 'IDR',
      description: (row.description as string) ?? null,
      notes: (row.notes as string) ?? null,
      transactionDate: row.transaction_date as string,
      referenceId: (row.reference_id as string) ?? null,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineFinancialTransaction['syncStatus']) ?? 'pending',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineFinancialTransaction[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM financial_transactions WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY transaction_date DESC, created_at DESC`,
      [organizationId],
    );
    return rows.map(FinancialTransactionRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineFinancialTransaction | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM financial_transactions WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return FinancialTransactionRepository.mapRow(rows[0]);
  }

  async create(input: FinancialTransactionFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `txn_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO financial_transactions
        (id, category_id, type, amount_cents, currency, description, notes, transaction_date, reference_id, organization_id, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0)`,
      [
        id,
        input.categoryId ?? null,
        input.type,
        input.amountCents,
        input.currency,
        input.description ?? null,
        input.notes ?? null,
        input.transactionDate,
        input.referenceId ?? null,
        organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE financial_transactions SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE financial_transactions SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }

  async getSummary(organizationId: string): Promise<{
    totalIncomeCents: number;
    totalExpenseCents: number;
    transactionCount: number;
  }> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT type, SUM(amount_cents) AS total, COUNT(*) AS cnt
       FROM financial_transactions
       WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       GROUP BY type`,
      [organizationId],
    );
    let totalIncomeCents = 0;
    let totalExpenseCents = 0;
    let transactionCount = 0;
    for (const row of rows) {
      const total = Number(row.total) ?? 0;
      const cnt = Number(row.cnt) ?? 0;
      transactionCount += cnt;
      if (row.type === 'income') {
        totalIncomeCents += total;
      } else {
        totalExpenseCents += total;
      }
    }
    return { totalIncomeCents, totalExpenseCents, transactionCount };
  }

  async getTransactionsByCategory(
    organizationId: string,
  ): Promise<Array<{ categoryId: string | null; categoryName: string | null; categoryColor: string | null; incomeCents: number; expenseCents: number; count: number }>> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT t.category_id AS category_id,
              c.name AS category_name,
              c.color AS category_color,
              t.type AS type,
              SUM(t.amount_cents) AS total,
              COUNT(*) AS cnt
       FROM financial_transactions t
       LEFT JOIN financial_categories c ON t.category_id = c.id
       WHERE t.organization_id = ? AND (t.deleted_at IS NULL OR t.deleted_at = '')
       GROUP BY t.category_id, t.type`,
      [organizationId],
    );
    const map = new Map<string, {
      categoryId: string | null;
      categoryName: string | null;
      categoryColor: string | null;
      incomeCents: number;
      expenseCents: number;
      count: number;
    }>();
    for (const row of rows) {
      const key = row.category_id as string | null;
      if (!map.has(key ?? 'null')) {
        map.set(key ?? 'null', {
          categoryId: key,
          categoryName: (row.category_name as string) ?? null,
          categoryColor: (row.category_color as string) ?? null,
          incomeCents: 0,
          expenseCents: 0,
          count: 0,
        });
      }
      const entry = map.get(key ?? 'null')!;
      const total = Number(row.total) ?? 0;
      entry.count += Number(row.cnt) ?? 0;
      if (row.type === 'income') {
        entry.incomeCents += total;
      } else {
        entry.expenseCents += total;
      }
    }
    return Array.from(map.values());
  }
}

/**
 * Repository for financial budgets. Offline-first CRUD with sync status tracking.
 */
export class FinancialBudgetRepository {
  private static mapRow(row: Record<string, unknown>): OfflineFinancialBudget {
    return {
      id: row.id as string,
      categoryId: row.category_id as string,
      amountCents: Number(row.amount_cents) ?? 0,
      currency: (row.currency as string) ?? 'IDR',
      periodStart: row.period_start as string,
      periodEnd: row.period_end as string,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineFinancialBudget['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineFinancialBudget[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM financial_budgets WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY period_start DESC`,
      [organizationId],
    );
    return rows.map(FinancialBudgetRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineFinancialBudget | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM financial_budgets WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return FinancialBudgetRepository.mapRow(rows[0]);
  }

  async create(input: FinancialBudgetFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `bud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO financial_budgets
        (id, category_id, amount_cents, currency, period_start, period_end, organization_id, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        input.categoryId,
        input.amountCents,
        input.currency,
        input.periodStart,
        input.periodEnd,
        organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE financial_budgets SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE financial_budgets SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

export const financialCategoryRepository = new FinancialCategoryRepository();
export const financialTransactionRepository = new FinancialTransactionRepository();
export const financialBudgetRepository = new FinancialBudgetRepository();

/**
 * Repository for market commodities. Offline-first CRUD with sync status tracking.
 */
export class MarketCommodityRepository {
  private static mapRow(row: Record<string, unknown>): MarketCommodity {
    return {
      id: row.id as string,
      name: row.name as string,
      commodityCode: row.commodity_code as string,
      unit: row.unit as string,
      category: row.category as string,
      isActive: (row.is_active as number) === 1,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as MarketCommodity['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<MarketCommodity[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM market_commodities WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY name ASC`,
      [organizationId],
    );
    return rows.map(MarketCommodityRepository.mapRow);
  }

  async getById(id: string): Promise<MarketCommodity | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM market_commodities WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return MarketCommodityRepository.mapRow(rows[0]);
  }

  async getByCode(commodityCode: string): Promise<MarketCommodity | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM market_commodities WHERE commodity_code = ?',
      [commodityCode],
    );
    if (rows.length === 0) return null;
    return MarketCommodityRepository.mapRow(rows[0]);
  }

  async create(commodity: Omit<MarketCommodity, 'id' | 'syncStatus' | 'syncVersion'>): Promise<string> {
    const database = await openDatabase();
    const id = `com_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO market_commodities
        (id, name, commodity_code, unit, category, is_active, organization_id, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        commodity.name,
        commodity.commodityCode,
        commodity.unit,
        commodity.category,
        commodity.isActive ? 1 : 0,
        commodity.organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE market_commodities SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE market_commodities SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

/**
 * Repository for market prices. Offline-first CRUD with price change tracking.
 * Money is stored as integer cents.
 */
export class MarketPriceRepository {
  private static mapRow(row: Record<string, unknown>): MarketPrice {
    return {
      id: row.id as string,
      commodityId: row.commodity_id as string,
      commodityName: (row.commodity_name as string) ?? null,
      commodityCode: (row.commodity_code as string) ?? null,
      priceCents: Number(row.price_cents) ?? 0,
      currency: row.currency as string,
      priceDate: row.price_date as string,
      source: row.source as string,
      changeCents: row.change_cents !== null ? Number(row.change_cents) : null,
      changePercent: row.change_percent !== null ? Number(row.change_percent) : null,
      volume: row.volume !== null ? Number(row.volume) : null,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as MarketPrice['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<MarketPrice[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM market_prices WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY price_date DESC, created_at DESC`,
      [organizationId],
    );
    return rows.map(MarketPriceRepository.mapRow);
  }

  async getLatestByCommodity(commodityId: string, organizationId: string): Promise<MarketPrice | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM market_prices WHERE commodity_id = ? AND organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY price_date DESC, created_at DESC LIMIT 1`,
      [commodityId, organizationId],
    );
    if (rows.length === 0) return null;
    return MarketPriceRepository.mapRow(rows[0]);
  }

  async getById(id: string): Promise<MarketPrice | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM market_prices WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return MarketPriceRepository.mapRow(rows[0]);
  }

  async create(input: MarketPriceFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `price_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO market_prices
        (id, commodity_id, price_cents, currency, price_date, source, change_cents, change_percent, volume, organization_id, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0)`,
      [
        id,
        input.commodityId,
        input.priceCents,
        input.currency,
        input.priceDate,
        input.source ?? 'market',
        input.changeCents ?? null,
        input.changePercent ?? null,
        input.volume ?? null,
        organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE market_prices SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE market_prices SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }

  async getPriceHistory(commodityId: string, organizationId: string, limit = 30): Promise<MarketPrice[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM market_prices WHERE commodity_id = ? AND organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY price_date DESC LIMIT ?`,
      [commodityId, organizationId, limit],
    );
    return rows.map(MarketPriceRepository.mapRow);
  }
}

/**
 * Repository for price alerts. Offline-first CRUD with alert triggering.
 */
export class PriceAlertRepository {
  private static mapRow(row: Record<string, unknown>): PriceAlert {
    return {
      id: row.id as string,
      commodityId: row.commodity_id as string,
      commodityName: (row.commodity_name as string) ?? null,
      thresholdType: (row.threshold_type as PriceAlert['thresholdType']) ?? 'above',
      thresholdCents: Number(row.threshold_cents) ?? 0,
      currency: row.currency as string,
      isActive: (row.is_active as number) === 1,
      triggeredAt: (row.triggered_at as string) ?? null,
      organizationId: row.organization_id as string,
      userId: row.user_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as PriceAlert['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<PriceAlert[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM price_alerts WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY created_at DESC`,
      [organizationId],
    );
    return rows.map(PriceAlertRepository.mapRow);
  }

  async getActiveByCommodity(commodityId: string, organizationId: string): Promise<PriceAlert[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM price_alerts WHERE commodity_id = ? AND organization_id = ? AND is_active = 1 AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY created_at DESC`,
      [commodityId, organizationId],
    );
    return rows.map(PriceAlertRepository.mapRow);
  }

  async getById(id: string): Promise<PriceAlert | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM price_alerts WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return PriceAlertRepository.mapRow(rows[0]);
  }

  async create(input: PriceAlertFormInput, organizationId: string, userId: string): Promise<string> {
    const database = await openDatabase();
    const id = `alert_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO price_alerts
        (id, commodity_id, threshold_type, threshold_cents, currency, is_active, organization_id, user_id, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        input.commodityId,
        input.thresholdType,
        input.thresholdCents,
        input.currency,
        input.isActive ?? true ? 1 : 0,
        organizationId,
        userId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE price_alerts SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async toggleActive(id: string, isActive: boolean): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE price_alerts SET is_active = ?, updated_at = ? WHERE id = ?`,
      [isActive ? 1 : 0, new Date().toISOString(), id],
    );
  }

  async markTriggered(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE price_alerts SET triggered_at = ?, updated_at = ? WHERE id = ?`,
      [new Date().toISOString(), new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE price_alerts SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

export const marketCommodityRepository = new MarketCommodityRepository();
export const marketPriceRepository = new MarketPriceRepository();
export const priceAlertRepository = new PriceAlertRepository();

/**
 * Repository for equipment and assets. Offline-first CRUD with status tracking.
 */
export class EquipmentRepository {
  private static mapRow(row: Record<string, unknown>): OfflineEquipment {
    return {
      id: row.id as string,
      name: row.name as string,
      equipmentCode: row.equipment_code as string,
      type: (row.type as OfflineEquipment['type']) ?? 'other',
      category: row.category as string,
      brand: (row.brand as string) ?? null,
      model: (row.model as string) ?? null,
      serialNumber: (row.serial_number as string) ?? null,
      purchaseDate: (row.purchase_date as string) ?? null,
      purchasePriceCents:
        row.purchase_price_cents !== null ? Number(row.purchase_price_cents) : null,
      currency: row.currency as string,
      status: (row.status as OfflineEquipment['status']) ?? 'active',
      conditionRating: (row.condition_rating as OfflineEquipment['conditionRating']) ?? 'good',
      location: (row.location as string) ?? null,
      assignedWorkerId: (row.assigned_worker_id as string) ?? null,
      assignedFieldId: (row.assigned_field_id as string) ?? null,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineEquipment['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineEquipment[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM equipment WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY name ASC`,
      [organizationId],
    );
    return rows.map(EquipmentRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineEquipment | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM equipment WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return EquipmentRepository.mapRow(rows[0]);
  }

  async getByCode(equipmentCode: string): Promise<OfflineEquipment | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM equipment WHERE equipment_code = ?',
      [equipmentCode],
    );
    if (rows.length === 0) return null;
    return EquipmentRepository.mapRow(rows[0]);
  }

  async getByStatus(status: EquipmentStatus, organizationId: string): Promise<OfflineEquipment[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM equipment WHERE organization_id = ? AND status = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY name ASC`,
      [organizationId, status],
    );
    return rows.map(EquipmentRepository.mapRow);
  }

  async create(input: EquipmentFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `eq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO equipment
        (id, name, equipment_code, type, category, brand, model, serial_number,
         purchase_date, purchase_price_cents, currency, status, condition_rating,
         location, assigned_worker_id, assigned_field_id, organization_id, created_at, updated_at,
         sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        input.name,
        input.equipmentCode,
        input.type,
        input.category,
        input.brand ?? null,
        input.model ?? null,
        input.serialNumber ?? null,
        input.purchaseDate ?? null,
        input.purchasePriceCents ?? null,
        input.currency ?? 'IDR',
        input.status,
        input.conditionRating,
        input.location ?? null,
        input.assignedWorkerId ?? null,
        input.assignedFieldId ?? null,
        organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE equipment SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE equipment SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }

  async assignWorker(equipmentId: string, workerId: string | null): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE equipment SET assigned_worker_id = ?, updated_at = ? WHERE id = ?`,
      [workerId, new Date().toISOString(), equipmentId],
    );
  }
}

/**
 * Repository for equipment maintenance records.
 */
export class EquipmentMaintenanceRepository {
  private static mapRow(row: Record<string, unknown>): OfflineEquipmentMaintenance {
    return {
      id: row.id as string,
      equipmentId: row.equipment_id as string,
      equipmentName: (row.equipment_name as string) ?? null,
      maintenanceType: (row.maintenance_type as OfflineEquipmentMaintenance['maintenanceType']) ?? 'routine',
      description: row.description as string,
      maintenanceDate: row.maintenance_date as string,
      nextDueDate: (row.next_due_date as string) ?? null,
      costCents: Number(row.cost_cents) ?? 0,
      currency: row.currency as string,
      performedBy: (row.performed_by as string) ?? null,
      notes: (row.notes as string) ?? null,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineEquipmentMaintenance['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineEquipmentMaintenance[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM equipment_maintenance WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY maintenance_date DESC`,
      [organizationId],
    );
    return rows.map(EquipmentMaintenanceRepository.mapRow);
  }

  async getByEquipment(equipmentId: string): Promise<OfflineEquipmentMaintenance[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM equipment_maintenance WHERE equipment_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY maintenance_date DESC`,
      [equipmentId],
    );
    return rows.map(EquipmentMaintenanceRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineEquipmentMaintenance | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM equipment_maintenance WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return EquipmentMaintenanceRepository.mapRow(rows[0]);
  }

  async create(input: MaintenanceFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `maint_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO equipment_maintenance
        (id, equipment_id, maintenance_type, description, maintenance_date, next_due_date,
         cost_cents, currency, performed_by, notes, organization_id, created_at, updated_at,
         sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        input.equipmentId,
        input.maintenanceType,
        input.description,
        input.maintenanceDate,
        input.nextDueDate ?? null,
        input.costCents ?? 0,
        input.currency ?? 'IDR',
        input.performedBy ?? null,
        input.notes ?? null,
        organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE equipment_maintenance SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE equipment_maintenance SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }

  async getUpcomingMaintenance(organizationId: string): Promise<OfflineEquipmentMaintenance[]> {
    const database = await openDatabase();
    const today = new Date().toISOString().split('T')[0];
    const rows = await querySql(
      database,
      `SELECT * FROM equipment_maintenance WHERE organization_id = ? AND is_active = 1
       AND next_due_date IS NOT NULL AND next_due_date <= ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY next_due_date ASC`,
      [organizationId, today],
    );
    return rows.map(EquipmentMaintenanceRepository.mapRow);
  }
}

/**
 * Repository for equipment usage logs.
 */
export class EquipmentUsageLogRepository {
  private static mapRow(row: Record<string, unknown>): OfflineEquipmentUsageLog {
    return {
      id: row.id as string,
      equipmentId: row.equipment_id as string,
      equipmentName: (row.equipment_name as string) ?? null,
      workerId: (row.worker_id as string) ?? null,
      fieldId: (row.field_id as string) ?? null,
      startTime: row.start_time as string,
      endTime: (row.end_time as string) ?? null,
      hoursUsed: Number(row.hours_used) ?? 0,
      fuelUsedLiters: row.fuel_used_liters !== null ? Number(row.fuel_used_liters) : null,
      activityDescription: (row.activity_description as string) ?? null,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineEquipmentUsageLog['syncStatus']) ?? 'pending',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineEquipmentUsageLog[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM equipment_usage_logs WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY start_time DESC`,
      [organizationId],
    );
    return rows.map(EquipmentUsageLogRepository.mapRow);
  }

  async getByEquipment(equipmentId: string): Promise<OfflineEquipmentUsageLog[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM equipment_usage_logs WHERE equipment_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY start_time DESC`,
      [equipmentId],
    );
    return rows.map(EquipmentUsageLogRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineEquipmentUsageLog | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM equipment_usage_logs WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return EquipmentUsageLogRepository.mapRow(rows[0]);
  }

  async create(input: UsageLogFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `usage_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO equipment_usage_logs
        (id, equipment_id, worker_id, field_id, start_time, end_time, hours_used,
         fuel_used_liters, activity_description, organization_id, created_at, updated_at,
         sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0)`,
      [
        id,
        input.equipmentId,
        input.workerId ?? null,
        input.fieldId ?? null,
        input.startTime,
        input.endTime ?? null,
        input.hoursUsed ?? 0,
        input.fuelUsedLiters ?? null,
        input.activityDescription ?? null,
        organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE equipment_usage_logs SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE equipment_usage_logs SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }

  async getTotalHours(equipmentId: string): Promise<number> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT SUM(hours_used) AS total_hours FROM equipment_usage_logs
       WHERE equipment_id = ? AND (deleted_at IS NULL OR deleted_at = '')`,
      [equipmentId],
    );
    return Number(rows[0].total_hours) ?? 0;
  }
}

export const equipmentRepository = new EquipmentRepository();
export const equipmentMaintenanceRepository = new EquipmentMaintenanceRepository();
export const equipmentUsageLogRepository = new EquipmentUsageLogRepository();

/**
 * Repository for satellite observations.
 */
export class SatelliteObservationRepository {
  private static mapRow(row: Record<string, unknown>): OfflineSatelliteObservation {
    return {
      id: row.id as string,
      captureDate: (row.capture_date as string) ?? '',
      source: (row.source as string) ?? 'satellite',
      ndvi: row.ndvi !== null ? Number(row.ndvi) : null,
      cloudCover: row.cloud_cover !== null ? Number(row.cloud_cover) : null,
      status: (row.status as OfflineSatelliteObservation['status']) ?? 'READY',
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineSatelliteObservation['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineSatelliteObservation[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM satellite_observations WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY capture_date DESC`,
      [organizationId],
    );
    return rows.map(SatelliteObservationRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineSatelliteObservation | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM satellite_observations WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return SatelliteObservationRepository.mapRow(rows[0]);
  }

  async create(input: SatelliteObservationFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `sat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO satellite_observations
        (id, capture_date, source, ndvi, cloud_cover, status, organization_id, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        input.captureDate,
        input.source,
        input.ndvi ?? null,
        input.cloudCover ?? null,
        input.status ?? 'READY',
        organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE satellite_observations SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE satellite_observations SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

/**
 * Repository for AI predictions.
 */
export class AIPredictionRepository {
  private static mapRow(row: Record<string, unknown>): OfflineAIPrediction {
    return {
      id: row.id as string,
      type: row.type as string,
      status: (row.status as OfflineAIPrediction['status']) ?? 'pending',
      confidence: row.confidence !== null ? Number(row.confidence) : null,
      result: (row.result as string) ?? null,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineAIPrediction['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineAIPrediction[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM ai_predictions WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY created_at DESC`,
      [organizationId],
    );
    return rows.map(AIPredictionRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineAIPrediction | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM ai_predictions WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return AIPredictionRepository.mapRow(rows[0]);
  }

  async create(input: AIPredictionFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `ai_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO ai_predictions
        (id, type, status, confidence, result, organization_id, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        input.type,
        input.status ?? 'pending',
        input.confidence ?? null,
        input.result ?? null,
        organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE ai_predictions SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE ai_predictions SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

/**
 * Repository for crop cycles.
 */
export class CropCycleRepository {
  private static mapRow(row: Record<string, unknown>): OfflineCropCycle {
    return {
      id: row.id as string,
      name: row.name as string,
      status: (row.status as OfflineCropCycle['status']) ?? 'planning',
      plantingDate: (row.planting_date as string) ?? null,
      expectedHarvest: (row.expected_harvest as string) ?? null,
      fieldId: (row.field_id as string) ?? null,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineCropCycle['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineCropCycle[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM crop_cycles WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY updated_at DESC`,
      [organizationId],
    );
    return rows.map(CropCycleRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineCropCycle | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM crop_cycles WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return CropCycleRepository.mapRow(rows[0]);
  }

  async create(input: CropCycleFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `cc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO crop_cycles
        (id, name, status, planting_date, expected_harvest, field_id, organization_id, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        input.name,
        input.status ?? 'planning',
        input.plantingDate ?? null,
        input.expectedHarvest ?? null,
        input.fieldId ?? null,
        organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE crop_cycles SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE crop_cycles SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

/**
 * Repository for farm activities.
 */
export class FarmActivityRepository {
  private static mapRow(row: Record<string, unknown>): OfflineFarmActivity {
    return {
      id: row.id as string,
      category: row.category as string,
      activityDate: row.activity_date as string,
      description: (row.description as string) ?? null,
      fieldId: (row.field_id as string) ?? null,
      workerId: (row.worker_id as string) ?? null,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineFarmActivity['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineFarmActivity[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM farm_activities WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY activity_date DESC`,
      [organizationId],
    );
    return rows.map(FarmActivityRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineFarmActivity | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM farm_activities WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return FarmActivityRepository.mapRow(rows[0]);
  }

  async create(input: FarmActivityFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO farm_activities
        (id, category, activity_date, description, field_id, worker_id, organization_id, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        input.category,
        input.activityDate,
        input.description ?? null,
        input.fieldId ?? null,
        input.workerId ?? null,
        organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE farm_activities SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE farm_activities SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

/**
 * Repository for harvests.
 */
export class HarvestRepository {
  private static mapRow(row: Record<string, unknown>): OfflineHarvest {
    return {
      id: row.id as string,
      harvestDate: row.harvest_date as string,
      harvestQuantity: Number(row.harvest_quantity) ?? 0,
      unit: (row.unit as string) ?? 'kg',
      qualityGrade: (row.quality_grade as string) ?? 'A',
      fieldId: (row.field_id as string) ?? null,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineHarvest['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineHarvest[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM harvests WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY harvest_date DESC`,
      [organizationId],
    );
    return rows.map(HarvestRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineHarvest | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM harvests WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return HarvestRepository.mapRow(rows[0]);
  }

  async create(input: HarvestFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `harv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO harvests
        (id, harvest_date, harvest_quantity, unit, quality_grade, field_id, organization_id, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        input.harvestDate,
        input.harvestQuantity,
        input.unit,
        input.qualityGrade,
        input.fieldId ?? null,
        organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE harvests SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE harvests SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

export const satelliteObservationRepository = new SatelliteObservationRepository();
export const aiPredictionRepository = new AIPredictionRepository();
export const cropCycleRepository = new CropCycleRepository();
export const farmActivityRepository = new FarmActivityRepository();
export const harvestRepository = new HarvestRepository();

/**
 * Repository for billing plans.
 */
export class BillingPlanRepository {
  private static mapRow(row: Record<string, unknown>): OfflineBillingPlan {
    return {
      id: row.id as string,
      name: row.name as string,
      code: row.code as string,
      description: (row.description as string) ?? null,
      priceCents: Number(row.price_cents) ?? 0,
      currency: (row.currency as string) ?? 'IDR',
      intervalType: (row.interval_type as OfflineBillingPlan['intervalType']) ?? 'monthly',
      intervalCount: Number(row.interval_count) ?? 1,
      isActive: (row.is_active as number) === 1,
      organizationId: row.organization_id as string,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineBillingPlan['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineBillingPlan[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM billing_plans WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY name ASC`,
      [organizationId],
    );
    return rows.map(BillingPlanRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineBillingPlan | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM billing_plans WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return BillingPlanRepository.mapRow(rows[0]);
  }

  async create(input: BillingPlanFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `plan_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO billing_plans
        (id, name, code, description, price_cents, currency, interval_type, interval_count,
         is_active, organization_id, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        input.name,
        input.code,
        input.description ?? null,
        input.priceCents,
        input.currency ?? 'IDR',
        input.intervalType ?? 'monthly',
        input.intervalCount ?? 1,
        input.isActive ?? true ? 1 : 0,
        organizationId,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE billing_plans SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE billing_plans SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

/**
 * Repository for subscriptions.
 */
export class SubscriptionRepository {
  private static mapRow(row: Record<string, unknown>): OfflineSubscription {
    return {
      id: row.id as string,
      planId: row.plan_id as string,
      planName: (row.plan_name as string) ?? null,
      planCode: (row.plan_code as string) ?? null,
      organizationId: row.organization_id as string,
      status: (row.status as OfflineSubscription['status']) ?? 'active',
      currentPeriodStart: row.current_period_start as string,
      currentPeriodEnd: row.current_period_end as string,
      cancelAtPeriodEnd: (row.cancel_at_period_end as number) === 1,
      canceledAt: (row.canceled_at as string) ?? null,
      trialStart: (row.trial_start as string) ?? null,
      trialEnd: (row.trial_end as string) ?? null,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineSubscription['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineSubscription[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT s.*, p.name AS plan_name, p.code AS plan_code
       FROM subscriptions s
       LEFT JOIN billing_plans p ON s.plan_id = p.id
       WHERE s.organization_id = ? AND (s.deleted_at IS NULL OR s.deleted_at = '')
       ORDER BY s.created_at DESC`,
      [organizationId],
    );
    return rows.map(SubscriptionRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineSubscription | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT s.*, p.name AS plan_name, p.code AS plan_code
       FROM subscriptions s
       LEFT JOIN billing_plans p ON s.plan_id = p.id
       WHERE s.id = ?`,
      [id],
    );
    if (rows.length === 0) return null;
    return SubscriptionRepository.mapRow(rows[0]);
  }

  async create(input: SubscriptionFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO subscriptions
        (id, plan_id, organization_id, status, current_period_start, current_period_end,
         cancel_at_period_end, canceled_at, trial_start, trial_end, created_at, updated_at,
         sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        input.planId,
        organizationId,
        input.status ?? 'active',
        input.currentPeriodStart,
        input.currentPeriodEnd,
        input.cancelAtPeriodEnd ?? false ? 1 : 0,
        input.canceledAt ?? null,
        input.trialStart ?? null,
        input.trialEnd ?? null,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE subscriptions SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE subscriptions SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

/**
 * Repository for payment methods.
 */
export class PaymentMethodRepository {
  private static mapRow(row: Record<string, unknown>): OfflinePaymentMethod {
    return {
      id: row.id as string,
      organizationId: row.organization_id as string,
      type: (row.type as OfflinePaymentMethod['type']) ?? 'bank_transfer',
      provider: row.provider as string,
      accountNumber: (row.account_number as string) ?? null,
      accountName: (row.account_name as string) ?? null,
      isDefault: (row.is_default as number) === 1,
      isActive: (row.is_active as number) === 1,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflinePaymentMethod['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflinePaymentMethod[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM payment_methods WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY is_default DESC, created_at DESC`,
      [organizationId],
    );
    return rows.map(PaymentMethodRepository.mapRow);
  }

  async getById(id: string): Promise<OfflinePaymentMethod | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM payment_methods WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return PaymentMethodRepository.mapRow(rows[0]);
  }

  async create(input: PaymentMethodFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `pm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO payment_methods
        (id, organization_id, type, provider, account_number, account_name,
         is_default, is_active, created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        organizationId,
        input.type,
        input.provider,
        input.accountNumber ?? null,
        input.accountName ?? null,
        input.isDefault ?? false ? 1 : 0,
        input.isActive ?? true ? 1 : 0,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE payment_methods SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE payment_methods SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }

  async setDefault(id: string, organizationId: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE payment_methods SET is_default = 0 WHERE organization_id = ? AND is_default = 1`,
      [organizationId],
    );
    await mutateSql(
      database,
      `UPDATE payment_methods SET is_default = 1, updated_at = ? WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async update(
    id: string,
    input: PaymentMethodFormInput,
    organizationId: string,
  ): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE payment_methods
        SET type = ?, provider = ?, account_number = ?, account_name = ?,
            is_default = ?, is_active = ?, updated_at = ?
        WHERE id = ? AND organization_id = ?`,
      [
        input.type,
        input.provider,
        input.accountNumber ?? null,
        input.accountName ?? null,
        input.isDefault ?? false ? 1 : 0,
        input.isActive ?? true ? 1 : 0,
        new Date().toISOString(),
        id,
        organizationId,
      ],
    );
  }
}

/**
 * Repository for invoices.
 */
export class InvoiceRepository {
  private static mapRow(row: Record<string, unknown>): OfflineInvoice {
    return {
      id: row.id as string,
      invoiceNumber: row.invoice_number as string,
      subscriptionId: (row.subscription_id as string) ?? null,
      organizationId: row.organization_id as string,
      status: (row.status as OfflineInvoice['status']) ?? 'draft',
      subtotalCents: Number(row.subtotal_cents) ?? 0,
      taxCents: Number(row.tax_cents) ?? 0,
      totalCents: Number(row.total_cents) ?? 0,
      currency: (row.currency as string) ?? 'IDR',
      dueDate: (row.due_date as string) ?? null,
      paidAt: (row.paid_at as string) ?? null,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineInvoice['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(organizationId: string): Promise<OfflineInvoice[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM invoices WHERE organization_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY created_at DESC`,
      [organizationId],
    );
    return rows.map(InvoiceRepository.mapRow);
  }

  async getById(id: string): Promise<OfflineInvoice | null> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      'SELECT * FROM invoices WHERE id = ?',
      [id],
    );
    if (rows.length === 0) return null;
    return InvoiceRepository.mapRow(rows[0]);
  }

  async create(input: InvoiceFormInput, organizationId: string): Promise<string> {
    const database = await openDatabase();
    const id = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO invoices
        (id, invoice_number, subscription_id, organization_id, status, subtotal_cents,
         tax_cents, total_cents, currency, due_date, paid_at, created_at, updated_at,
         sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        `INV-${Date.now()}`,
        input.subscriptionId ?? null,
        organizationId,
        input.status ?? 'draft',
        input.subtotalCents,
        input.taxCents ?? 0,
        input.totalCents,
        input.currency ?? 'IDR',
        input.dueDate ?? null,
        null,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE invoices SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE invoices SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }

  async markAsPaid(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE invoices SET status = 'paid', paid_at = ?, updated_at = ? WHERE id = ?`,
      [new Date().toISOString(), new Date().toISOString(), id],
    );
  }
}

/**
 * Repository for invoice line items.
 */
export class InvoiceLineItemRepository {
  private static mapRow(row: Record<string, unknown>): OfflineInvoiceLineItem {
    return {
      id: row.id as string,
      invoiceId: row.invoice_id as string,
      description: row.description as string,
      quantity: Number(row.quantity) ?? 1,
      unitPriceCents: Number(row.unit_price_cents) ?? 0,
      totalCents: Number(row.total_cents) ?? 0,
      createdAt: (row.created_at as string) ?? null,
      updatedAt: (row.updated_at as string) ?? null,
      deletedAt: (row.deleted_at as string) ?? null,
      syncStatus: (row.sync_status as OfflineInvoiceLineItem['syncStatus']) ?? 'synced',
      syncVersion: Number(row.sync_version) ?? 0,
    };
  }

  async getAll(invoiceId: string): Promise<OfflineInvoiceLineItem[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM invoice_line_items WHERE invoice_id = ? AND (deleted_at IS NULL OR deleted_at = '')
       ORDER BY created_at ASC`,
      [invoiceId],
    );
    return rows.map(InvoiceLineItemRepository.mapRow);
  }

  async create(input: InvoiceLineItemFormInput): Promise<string> {
    const database = await openDatabase();
    const id = `inv_item_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO invoice_line_items
        (id, invoice_id, description, quantity, unit_price_cents, total_cents,
         created_at, updated_at, sync_status, sync_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'synced', 0)`,
      [
        id,
        input.invoiceId,
        input.description,
        input.quantity ?? 1,
        input.unitPriceCents,
        input.totalCents,
        now,
        now,
      ],
    );
    return id;
  }

  async softDelete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE invoice_line_items SET deleted_at = ?, sync_status = 'deleted' WHERE id = ?`,
      [new Date().toISOString(), id],
    );
  }

  async markSynced(id: string, version: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE invoice_line_items SET sync_status = 'synced', sync_version = ?, updated_at = ? WHERE id = ?`,
      [version, new Date().toISOString(), id],
    );
  }
}

export const billingPlanRepository = new BillingPlanRepository();
export const subscriptionRepository = new SubscriptionRepository();
export const paymentMethodRepository = new PaymentMethodRepository();
export const invoiceRepository = new InvoiceRepository();
export const invoiceLineItemRepository = new InvoiceLineItemRepository();

import type { SyncConflict, AttachmentQueueItem } from '../types/offline';

/**
 * Repository for sync conflicts. Stores conflicts detected during sync
 * (HTTP 409) and tracks manual resolution.
 */
export class ConflictRepository {
  private static mapRow(row: Record<string, unknown>): SyncConflict {
    return {
      id: row.id as string,
      operationId: row.operation_id as string,
      entityType: row.entity_type as string,
      entityId: row.entity_id as string,
      localData: row.local_data as string,
      serverData: row.server_data as string,
      resolutionStatus: (row.resolution_status as SyncConflict['resolutionStatus']) ?? 'pending',
      resolutionAction: (row.resolution_action as SyncConflict['resolutionAction']) ?? undefined,
      resolvedAt: (row.resolved_at as string) ?? null,
      createdAt: row.created_at as string,
      organizationId: row.organization_id as string,
    };
  }

  async create(conflict: Omit<SyncConflict, 'id' | 'createdAt' | 'resolutionStatus' | 'resolutionAction' | 'resolvedAt'>): Promise<string> {
    const database = await openDatabase();
    const id = `conflict_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO sync_conflicts
        (id, operation_id, entity_type, entity_id, local_data, server_data, resolution_status, created_at, organization_id)
      VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [id, conflict.operationId, conflict.entityType, conflict.entityId, conflict.localData, conflict.serverData, now, conflict.organizationId],
    );
    return id;
  }

  async getPending(organizationId: string): Promise<SyncConflict[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM sync_conflicts WHERE organization_id = ? AND resolution_status = 'pending' ORDER BY created_at DESC`,
      [organizationId],
    );
    return rows.map(ConflictRepository.mapRow);
  }

  async resolve(conflictId: string, action: 'keep_local' | 'overwrite_server' | 'merge'): Promise<void> {
    const database = await openDatabase();
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `UPDATE sync_conflicts SET resolution_status = 'resolved', resolution_action = ?, resolved_at = ? WHERE id = ?`,
      [action, now, conflictId],
    );
  }

  async getAll(organizationId: string): Promise<SyncConflict[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM sync_conflicts WHERE organization_id = ? ORDER BY created_at DESC`,
      [organizationId],
    );
    return rows.map(ConflictRepository.mapRow);
  }
}

/**
 * Repository for attachment queue. Manages file attachments awaiting upload.
 */
export class AttachmentQueueRepository {
  private static mapRow(row: Record<string, unknown>): AttachmentQueueItem {
    return {
      id: row.id as string,
      operationId: (row.operation_id as string) ?? null,
      localUri: row.local_uri as string,
      remotePath: row.remote_path as string,
      mimeType: row.mime_type as string,
      organizationId: row.organization_id as string,
      status: (row.status as AttachmentQueueItem['status']) ?? 'pending',
      retries: Number(row.retries) ?? 0,
      nextRetryAt: Number(row.next_retry_at) ?? 0,
      createdAt: row.created_at as string,
      uploadedAt: (row.uploaded_at as string) ?? null,
      errorMessage: (row.error_message as string) ?? null,
    };
  }

  async create(attachment: Omit<AttachmentQueueItem, 'id' | 'createdAt' | 'status' | 'retries'>): Promise<string> {
    const database = await openDatabase();
    const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    const nextRetryAt = Date.now();
    await mutateSql(
      database,
      `INSERT INTO attachment_queue
        (id, operation_id, local_uri, remote_path, mime_type, organization_id, status, retries, next_retry_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'pending', 0, ?, ?)`,
      [id, attachment.operationId ?? null, attachment.localUri, attachment.remotePath, attachment.mimeType, attachment.organizationId, nextRetryAt, now],
    );
    return id;
  }

  async getPending(organizationId: string): Promise<AttachmentQueueItem[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM attachment_queue WHERE organization_id = ? AND status = 'pending' AND next_retry_at <= ? ORDER BY created_at ASC`,
      [organizationId, Date.now()],
    );
    return rows.map(AttachmentQueueRepository.mapRow);
  }

  async markUploading(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE attachment_queue SET status = 'uploading' WHERE id = ?`,
      [id],
    );
  }

  async markUploaded(id: string): Promise<void> {
    const database = await openDatabase();
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `UPDATE attachment_queue SET status = 'uploaded', uploaded_at = ? WHERE id = ?`,
      [now, id],
    );
  }

  async markFailed(id: string, errorMessage: string, retries: number, nextRetryAt: number): Promise<void> {
    const database = await openDatabase();
    await mutateSql(
      database,
      `UPDATE attachment_queue SET status = 'failed', error_message = ?, retries = ?, next_retry_at = ? WHERE id = ?`,
      [errorMessage, retries, nextRetryAt, id],
    );
  }

  async getAll(organizationId: string): Promise<AttachmentQueueItem[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM attachment_queue WHERE organization_id = ? ORDER BY created_at DESC`,
      [organizationId],
    );
    return rows.map(AttachmentQueueRepository.mapRow);
  }
}

export const conflictRepository = new ConflictRepository();
export const attachmentQueueRepository = new AttachmentQueueRepository();

import type { OfflineMapPackage } from '../types/offline';

/**
 * Repository for offline map packages. Manages map tile package metadata
 * for offline map usage.
 */
export class OfflineMapRepository {
  private static mapRow(row: Record<string, unknown>): OfflineMapPackage {
    return {
      id: row.id as string,
      name: row.name as string,
      regionName: row.region_name as string,
      boundsNorth: Number(row.bounds_north),
      boundsSouth: Number(row.bounds_south),
      boundsEast: Number(row.bounds_east),
      boundsWest: Number(row.bounds_west),
      minZoom: Number(row.min_z) ?? 0,
      maxZoom: Number(row.max_z) ?? 18,
      tileSize: Number(row.tile_size) ?? 256,
      sizeBytes: Number(row.size_bytes) ?? 0,
      status: (row.status as OfflineMapPackage['status']) ?? 'pending',
      progress: Number(row.progress) ?? 0,
      organizationId: row.organization_id as string,
      createdAt: row.created_at as string,
      updatedAt: (row.updated_at as string) ?? null,
      downloadedAt: (row.downloaded_at as string) ?? null,
    };
  }

  async create(pkg: Omit<OfflineMapPackage, 'id' | 'createdAt' | 'updatedAt' | 'downloadedAt'>): Promise<string> {
    const database = await openDatabase();
    const id = `map_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `INSERT INTO offline_map_packages
        (id, name, region_name, bounds_north, bounds_south, bounds_east, bounds_west,
         min_z, max_z, tile_size, size_bytes, status, progress, organization_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, pkg.name, pkg.regionName, pkg.boundsNorth, pkg.boundsSouth,
        pkg.boundsEast, pkg.boundsWest, pkg.minZoom ?? 0, pkg.maxZoom ?? 18,
        pkg.tileSize ?? 256, pkg.sizeBytes ?? 0, pkg.status, pkg.progress ?? 0,
        pkg.organizationId, now,
      ],
    );
    return id;
  }

  async getAll(organizationId: string): Promise<OfflineMapPackage[]> {
    const database = await openDatabase();
    const rows = await querySql(
      database,
      `SELECT * FROM offline_map_packages WHERE organization_id = ? ORDER BY created_at DESC`,
      [organizationId],
    );
    return rows.map(OfflineMapRepository.mapRow);
  }

  async updateStatus(id: string, status: OfflineMapPackage['status'], progress?: number): Promise<void> {
    const database = await openDatabase();
    const now = new Date().toISOString();
    if (progress !== undefined) {
      await mutateSql(
        database,
        `UPDATE offline_map_packages SET status = ?, progress = ?, updated_at = ? WHERE id = ?`,
        [status, progress, now, id],
      );
    } else {
      await mutateSql(
        database,
        `UPDATE offline_map_packages SET status = ?, updated_at = ? WHERE id = ?`,
        [status, now, id],
      );
    }
  }

  async markDownloaded(id: string, sizeBytes: number): Promise<void> {
    const database = await openDatabase();
    const now = new Date().toISOString();
    await mutateSql(
      database,
      `UPDATE offline_map_packages SET status = 'downloaded', progress = 100, size_bytes = ?, updated_at = ?, downloaded_at = ? WHERE id = ?`,
      [sizeBytes, now, now, id],
    );
  }

  async delete(id: string): Promise<void> {
    const database = await openDatabase();
    await mutateSql(database, `DELETE FROM offline_map_packages WHERE id = ?`, [id]);
  }
}

export const offlineMapRepository = new OfflineMapRepository();
