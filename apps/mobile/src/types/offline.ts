export type SyncStatus = 'idle' | 'syncing' | 'error' | 'offline';

export type SyncOperation = {
  id: string;
  method: 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  body?: string;
  queuedAt: number;
  retries: number;
  nextRetryAt: number;
  dedupKey: string;
};

export type SyncMetadata = {
  lastSyncAt: number | null;
  pendingCount: number;
  status: SyncStatus;
  lastError: string | null;
};

export type OfflineFarm = {
  id: string;
  name: string;
  organizationId: string;
  areaHectares?: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type OfflineField = {
  id: string;
  farmId: string;
  name: string;
  boundary?: string | null; // GeoJSON string
  areaHectares?: number | null;
  cropType?: string | null;
  status?: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type OfflineObservation = {
  id: string;
  fieldId: string;
  observationType: 'crop_health' | 'pest_disease' | 'worker_activity';
  gpsLat?: number | null;
  gpsLon?: number | null;
  gpsAccuracy?: number | null;
  photoUri?: string | null;
  notes?: string | null;
  createdAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
};

export type ConflictResolution = 'keep_local' | 'overwrite_server' | 'merge';

export type ObservationFormInput = {
  fieldId: string;
  observationType: OfflineObservation['observationType'];
  gpsLat?: number | null;
  gpsLon?: number | null;
  gpsAccuracy?: number | null;
  photoUri?: string | null;
  notes?: string | null;
};

export type ObservationDetail = OfflineObservation & {
  photoUri?: string | null;
  photoLocalUri?: string | null;
  syncedAt?: string | null;
};

export type ObservationListItem = {
  id: string;
  fieldId: string;
  observationType: OfflineObservation['observationType'];
  observationTypeLabel: string;
  gpsLat?: number | null;
  gpsLon?: number | null;
  photoUri?: string | null;
  notes?: string | null;
  createdAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
};

export type OfflineWorker = {
  id: string;
  name: string;
  role: string;
  phone?: string | null;
  email?: string | null;
  status: 'active' | 'inactive' | 'on_leave';
  hireDate?: string | null;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type OfflineTask = {
  id: string;
  title: string;
  description?: string | null;
  fieldId?: string | null;
  workerId?: string | null;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high';
  dueDate?: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type OfflineAttendance = {
  id: string;
  workerId: string;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  date: string;
  location?: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
};

export type WorkerFormInput = {
  name: string;
  role: string;
  phone?: string | null;
  email?: string | null;
  status: OfflineWorker['status'];
  hireDate?: string | null;
};

export type TaskFormInput = {
  title: string;
  description?: string | null;
  fieldId?: string | null;
  workerId?: string | null;
  status: OfflineTask['status'];
  priority: OfflineTask['priority'];
  dueDate?: string | null;
};

export type WorkerListItem = {
  id: string;
  name: string;
  role: string;
  phone?: string | null;
  status: OfflineWorker['status'];
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
};

export type TaskListItem = {
  id: string;
  title: string;
  description?: string | null;
  fieldId?: string | null;
  workerId?: string | null;
  workerName?: string | null;
  status: OfflineTask['status'];
  priority: OfflineTask['priority'];
  dueDate?: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
};

export type NotificationType =
  | 'task_assigned'
  | 'task_reminder'
  | 'task_completed'
  | 'attendance_reminder'
  | 'weather_alert'
  | 'crop_alert'
  | 'system_announcement'
  | 'sync_complete'
  | 'sync_error';

export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';

export type OfflineNotification = {
  id: string;
  title: string;
  body: string;
  type: NotificationType;
  priority: NotificationPriority;
  data?: Record<string, unknown> | null;
  readAt: string | null;
  deliveredAt: string | null;
  clickedAt: string | null;
  dismissedAt: string | null;
  scheduledAt: string | null;
  expiresAt: string | null;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type OfflineNotificationPreference = {
  id: string;
  organizationId: string;
  userId: string;
  taskAssigned: boolean;
  taskReminder: boolean;
  taskCompleted: boolean;
  attendanceReminder: boolean;
  weatherAlert: boolean;
  cropAlert: boolean;
  systemAnnouncement: boolean;
  syncComplete: boolean;
  syncError: boolean;
  pushEnabled: boolean;
  emailEnabled: boolean;
  quietHoursStart?: string | null;
  quietHoursEnd?: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type NotificationListItem = {
  id: string;
  title: string;
  body: string;
  type: NotificationType;
  priority: NotificationPriority;
  typeLabel: string;
  priorityLabel: string;
  readAt: string | null;
  createdAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
};

export type NotificationFormInput = {
  title: string;
  body: string;
  type: NotificationType;
  priority: NotificationPriority;
  data?: Record<string, unknown> | null;
  scheduledAt?: string | null;
  expiresAt?: string | null;
};

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  task_assigned: 'Tugas Ditugaskan',
  task_reminder: 'Pengingat Tugas',
  task_completed: 'Tugas Selesai',
  attendance_reminder: 'Pengingat Absensi',
  weather_alert: 'Peringatan Cuaca',
  crop_alert: 'Peringatan Tanaman',
  system_announcement: 'Pengumuman Sistem',
  sync_complete: 'Sinkronisasi Selesai',
  sync_error: 'Kesalahan Sinkronisasi',
};

export const NOTIFICATION_PRIORITY_LABELS: Record<NotificationPriority, string> = {
  low: 'Rendah',
  normal: 'Normal',
  high: 'Tinggi',
  urgent: 'Mendesak',
};

export const NOTIFICATION_TYPE_COLORS: Record<NotificationType, string> = {
  task_assigned: '#16a34a',
  task_reminder: '#3b82f6',
  task_completed: '#10b981',
  attendance_reminder: '#f59e0b',
  weather_alert: '#ef4444',
  crop_alert: '#ec4899',
  system_announcement: '#6366f1',
  sync_complete: '#10b981',
  sync_error: '#ef4444',
};

export type FinancialTransactionType = 'income' | 'expense';

export type OfflineFinancialCategory = {
  id: string;
  name: string;
  type: FinancialTransactionType;
  color: string;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type OfflineFinancialTransaction = {
  id: string;
  categoryId: string | null;
  type: FinancialTransactionType;
  amountCents: number;
  currency: string;
  description: string | null;
  notes: string | null;
  transactionDate: string;
  referenceId: string | null;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type OfflineFinancialBudget = {
  id: string;
  categoryId: string;
  amountCents: number;
  currency: string;
  periodStart: string;
  periodEnd: string;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type FinancialTransactionListItem = {
  id: string;
  categoryName: string | null;
  categoryColor: string | null;
  type: FinancialTransactionType;
  amountCents: number;
  currency: string;
  description: string | null;
  transactionDate: string;
  typeLabel: string;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
};

export type FinancialSummary = {
  totalIncomeCents: number;
  totalExpenseCents: number;
  netProfitCents: number;
  currency: string;
  transactionCount: number;
};

export type FinancialCategoryFormInput = {
  name: string;
  type: FinancialTransactionType;
  color?: string | null;
};

export type FinancialTransactionFormInput = {
  categoryId?: string | null;
  type: FinancialTransactionType;
  amountCents: number;
  currency: string;
  description?: string | null;
  notes?: string | null;
  transactionDate: string;
  referenceId?: string | null;
};

export type FinancialBudgetFormInput = {
  categoryId: string;
  amountCents: number;
  currency: string;
  periodStart: string;
  periodEnd: string;
};

export const FINANCIAL_TRANSACTION_TYPE_LABELS: Record<FinancialTransactionType, string> = {
  income: 'Pemasukan',
  expense: 'Pengeluaran',
};

export const DEFAULT_FINANCIAL_CATEGORIES: Array<{
  name: string;
  type: FinancialTransactionType;
  color: string;
}> = [
  { name: 'Penjualan Panen', type: 'income', color: '#16a34a' },
  { name: 'Subsidi Pemerintah', type: 'income', color: '#10b981' },
  { name: 'Lainnya (Pemasukan)', type: 'income', color: '#3b82f6' },
  { name: 'Bibit & Pupuk', type: 'expense', color: '#ef4444' },
  { name: 'Tenaga Kerja', type: 'expense', color: '#f59e0b' },
  { name: 'Peralatan & Mesin', type: 'expense', color: '#ec4899' },
  { name: 'Bahan Bakar', type: 'expense', color: '#6366f1' },
  { name: 'Lainnya (Pengeluaran)', type: 'expense', color: '#6b7280' },
];

export type MarketCommodity = {
  id: string;
  name: string;
  commodityCode: string;
  unit: string;
  category: string;
  isActive: boolean;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type MarketPrice = {
  id: string;
  commodityId: string;
  commodityName: string | null;
  commodityCode: string | null;
  priceCents: number;
  currency: string;
  priceDate: string;
  source: string;
  changeCents: number | null;
  changePercent: number | null;
  volume: number | null;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type PriceAlert = {
  id: string;
  commodityId: string;
  commodityName: string | null;
  thresholdType: 'above' | 'below';
  thresholdCents: number;
  currency: string;
  isActive: boolean;
  triggeredAt: string | null;
  organizationId: string;
  userId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type MarketPriceListItem = {
  id: string;
  commodityName: string;
  commodityCode: string;
  unit: string;
  priceCents: number;
  currency: string;
  priceDate: string;
  changeCents: number | null;
  changePercent: number | null;
  changeDirection: 'up' | 'down' | 'neutral';
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
};

export type MarketPriceFormInput = {
  commodityId: string;
  priceCents: number;
  currency: string;
  priceDate: string;
  source?: string | null;
  changeCents?: number | null;
  changePercent?: number | null;
  volume?: number | null;
};

export type PriceAlertFormInput = {
  commodityId: string;
  thresholdType: 'above' | 'below';
  thresholdCents: number;
  currency: string;
  isActive?: boolean;
};

export const DEFAULT_COMMODITIES: Array<{
  name: string;
  commodityCode: string;
  unit: string;
  category: string;
}> = [
  { name: 'Padi Gabah', commodityCode: 'RICE_PADDY', unit: 'kg', category: 'crops' },
  { name: 'Jagung', commodityCode: 'CORN', unit: 'kg', category: 'crops' },
  { name: 'Kedelai', commodityCode: 'SOYBEAN', unit: 'kg', category: 'crops' },
  { name: 'Kopi Arabica', commodityCode: 'COFFEE_ARABICA', unit: 'kg', category: 'crops' },
  { name: 'Kopi Robusta', commodityCode: 'COFFEE_ROBUSTA', unit: 'kg', category: 'crops' },
  { name: 'Kakao', commodityCode: 'COCOA', unit: 'kg', category: 'crops' },
  { name: 'Karet', commodityCode: 'RUBBER', unit: 'kg', category: 'crops' },
  { name: 'Kelapa Sawit', commodityCode: 'PALM_OIL', unit: 'kg', category: 'crops' },
  { name: 'Cabe Merah', commodityCode: 'CHILLI_RED', unit: 'kg', category: 'vegetables' },
  { name: 'Bawang Merah', commodityCode: 'SHALLOT', unit: 'kg', category: 'vegetables' },
];

export const COMMODITY_CATEGORY_LABELS: Record<string, string> = {
  crops: 'Tanaman Pangan',
  vegetables: 'Sayuran',
  plantation: 'Perkebunan',
  livestock: 'Ternak',
  fishery: 'Perikanan',
};

export type EquipmentType =
  | 'tractor'
  | 'harvester'
  | 'planter'
  | 'sprayer'
  | 'pump'
  | 'truck'
  | 'tool'
  | 'other';

export type EquipmentStatus = 'active' | 'maintenance' | 'repair' | 'inactive' | 'retired';

export type EquipmentCondition = 'excellent' | 'good' | 'fair' | 'poor';

export type MaintenanceType = 'routine' | 'repair' | 'inspection' | 'oil_change' | 'other';

export type OfflineEquipment = {
  id: string;
  name: string;
  equipmentCode: string;
  type: EquipmentType;
  category: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  purchaseDate: string | null;
  purchasePriceCents: number | null;
  currency: string;
  status: EquipmentStatus;
  conditionRating: EquipmentCondition;
  location: string | null;
  assignedWorkerId: string | null;
  assignedFieldId: string | null;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type OfflineEquipmentMaintenance = {
  id: string;
  equipmentId: string;
  equipmentName: string | null;
  maintenanceType: MaintenanceType;
  description: string;
  maintenanceDate: string;
  nextDueDate: string | null;
  costCents: number;
  currency: string;
  performedBy: string | null;
  notes: string | null;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type OfflineEquipmentUsageLog = {
  id: string;
  equipmentId: string;
  equipmentName: string | null;
  workerId: string | null;
  fieldId: string | null;
  startTime: string;
  endTime: string | null;
  hoursUsed: number;
  fuelUsedLiters: number | null;
  activityDescription: string | null;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type EquipmentListItem = {
  id: string;
  name: string;
  equipmentCode: string;
  type: EquipmentType;
  status: EquipmentStatus;
  conditionRating: EquipmentCondition;
  typeLabel: string;
  statusLabel: string;
  location: string | null;
  assignedWorkerId: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
};

export type EquipmentFormInput = {
  name: string;
  equipmentCode: string;
  type: EquipmentType;
  category: string;
  brand?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  purchaseDate?: string | null;
  purchasePriceCents?: number | null;
  currency?: string;
  status: EquipmentStatus;
  conditionRating: EquipmentCondition;
  location?: string | null;
  assignedWorkerId?: string | null;
  assignedFieldId?: string | null;
};

export type MaintenanceFormInput = {
  equipmentId: string;
  maintenanceType: MaintenanceType;
  description: string;
  maintenanceDate: string;
  nextDueDate?: string | null;
  costCents?: number;
  currency?: string;
  performedBy?: string | null;
  notes?: string | null;
};

export type UsageLogFormInput = {
  equipmentId: string;
  workerId?: string | null;
  fieldId?: string | null;
  startTime: string;
  endTime?: string | null;
  hoursUsed?: number;
  fuelUsedLiters?: number | null;
  activityDescription?: string | null;
};

export const EQUIPMENT_TYPE_LABELS: Record<EquipmentType, string> = {
  tractor: 'Traktor',
  harvester: 'Panen Mesin',
  planter: 'Mesin Tanam',
  sprayer: 'Pemiram',
  pump: 'Pompa Air',
  truck: 'Muat Angkut',
  tool: 'Alat Tangan',
  other: 'Lainnya',
};

export const EQUIPMENT_STATUS_LABELS: Record<EquipmentStatus, string> = {
  active: 'Aktif',
  maintenance: 'Perawatan',
  repair: 'Perbaikan',
  inactive: 'Tidak Aktif',
  retired: 'Cuti',
};

export const EQUIPMENT_CONDITION_LABELS: Record<EquipmentCondition, string> = {
  excellent: 'Baik Sekali',
  good: 'Baik',
  fair: 'Cukup',
  poor: 'Buruk',
};

export const EQUIPMENT_TYPE_COLORS: Record<EquipmentType, string> = {
  tractor: '#16a34a',
  harvester: '#3b82f6',
  planter: '#10b981',
  sprayer: '#f59e0b',
  pump: '#ec4899',
  truck: '#6366f1',
  tool: '#8b5cf6',
  other: '#6b7280',
};

export const DEFAULT_EQUIPMENT_CATEGORIES: Array<{
  name: string;
  type: EquipmentType;
  color: string;
}> = [
  { name: 'Traktor', type: 'tractor', color: '#16a34a' },
  { name: 'Mesin Panen', type: 'harvester', color: '#3b82f6' },
  { name: 'Mesin Tanam', type: 'planter', color: '#10b981' },
  { name: 'Pemiram Pestisida', type: 'sprayer', color: '#f59e0b' },
  { name: 'Pompa Air', type: 'pump', color: '#ec4899' },
  { name: 'Muat Angkut', type: 'truck', color: '#6366f1' },
  { name: 'Alat Tangan', type: 'tool', color: '#8b5cf6' },
];

export type SatelliteObservationStatus = 'READY' | 'PROCESSING' | 'FAILED';

export type OfflineSatelliteObservation = {
  id: string;
  captureDate: string;
  source: string;
  ndvi: number | null;
  cloudCover: number | null;
  status: SatelliteObservationStatus;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type SatelliteObservationFormInput = {
  captureDate: string;
  source: string;
  ndvi?: number | null;
  cloudCover?: number | null;
  status?: SatelliteObservationStatus;
};

export type AIPredictionStatus = 'pending' | 'completed' | 'failed';

export type OfflineAIPrediction = {
  id: string;
  type: string;
  status: AIPredictionStatus;
  confidence: number | null;
  result: string | null;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type AIPredictionFormInput = {
  type: string;
  status?: AIPredictionStatus;
  confidence?: number | null;
  result?: string | null;
};

export type CropCycleStatus = 'planning' | 'planting' | 'growing' | 'harvesting' | 'completed';

export type OfflineCropCycle = {
  id: string;
  name: string;
  status: CropCycleStatus;
  plantingDate: string | null;
  expectedHarvest: string | null;
  fieldId: string | null;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type CropCycleFormInput = {
  name: string;
  status?: CropCycleStatus;
  plantingDate?: string | null;
  expectedHarvest?: string | null;
  fieldId?: string | null;
};

export type OfflineFarmActivity = {
  id: string;
  category: string;
  activityDate: string;
  description: string | null;
  fieldId: string | null;
  workerId: string | null;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type FarmActivityFormInput = {
  category: string;
  activityDate: string;
  description?: string | null;
  fieldId?: string | null;
  workerId?: string | null;
};

export type OfflineHarvest = {
  id: string;
  harvestDate: string;
  harvestQuantity: number;
  unit: string;
  qualityGrade: string;
  fieldId: string | null;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type HarvestFormInput = {
  harvestDate: string;
  harvestQuantity: number;
  unit: string;
  qualityGrade: string;
  fieldId?: string | null;
};

export const SATELLITE_OBSERVATION_STATUS_LABELS: Record<SatelliteObservationStatus, string> = {
  READY: 'Siap',
  PROCESSING: 'Sedang Diproses',
  FAILED: 'Gagal',
};

export const AI_PREDICTION_STATUS_LABELS: Record<AIPredictionStatus, string> = {
  pending: 'Menunggu',
  completed: 'Selesai',
  failed: 'Gagal',
};

export const CROP_CYCLE_STATUS_LABELS: Record<CropCycleStatus, string> = {
  planning: 'Perencanaan',
  planting: 'Penanaman',
  growing: 'Pertumbuhan',
  harvesting: 'Panen',
  completed: 'Selesai',
};

export type SubscriptionStatus = 'active' | 'past_due' | 'canceled' | 'incomplete' | 'trialing';

export type OfflineBillingPlan = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  priceCents: number;
  currency: string;
  intervalType: 'monthly' | 'yearly';
  intervalCount: number;
  isActive: boolean;
  organizationId: string;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type OfflineSubscription = {
  id: string;
  planId: string;
  planName: string | null;
  planCode: string | null;
  organizationId: string;
  status: SubscriptionStatus;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  trialStart: string | null;
  trialEnd: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type OfflinePaymentMethod = {
  id: string;
  organizationId: string;
  type: 'bank_transfer' | 'credit_card' | 'e_wallet' | 'virtual_account';
  provider: string;
  accountNumber: string | null;
  accountName: string | null;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type InvoiceStatus = 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';

export type OfflineInvoice = {
  id: string;
  invoiceNumber: string;
  subscriptionId: string | null;
  organizationId: string;
  status: InvoiceStatus;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  currency: string;
  dueDate: string | null;
  paidAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type OfflineInvoiceLineItem = {
  id: string;
  invoiceId: string;
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
  createdAt: string | null;
  updatedAt: string | null;
  deletedAt: string | null;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
  syncVersion: number;
};

export type BillingPlanFormInput = {
  name: string;
  code: string;
  description?: string | null;
  priceCents: number;
  currency?: string;
  intervalType?: 'monthly' | 'yearly';
  intervalCount?: number;
  isActive?: boolean;
};

export type SubscriptionFormInput = {
  planId: string;
  status?: SubscriptionStatus;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd?: boolean;
  canceledAt?: string | null;
  trialStart?: string | null;
  trialEnd?: string | null;
};

export type PaymentMethodFormInput = {
  type: 'bank_transfer' | 'credit_card' | 'e_wallet' | 'virtual_account';
  provider: string;
  accountNumber?: string | null;
  accountName?: string | null;
  isDefault?: boolean;
  isActive?: boolean;
};

export type InvoiceFormInput = {
  subscriptionId?: string | null;
  status?: InvoiceStatus;
  subtotalCents: number;
  taxCents?: number;
  totalCents: number;
  currency?: string;
  dueDate?: string | null;
};

export type InvoiceLineItemFormInput = {
  invoiceId: string;
  description: string;
  quantity?: number;
  unitPriceCents: number;
  totalCents: number;
};

export type InvoiceListItem = {
  id: string;
  invoiceNumber: string;
  status: InvoiceStatus;
  totalCents: number;
  currency: string;
  dueDate: string | null;
  paidAt: string | null;
  statusLabel: string;
  syncStatus: 'synced' | 'pending' | 'conflict' | 'deleted';
};

export const SUBSCRIPTION_STATUS_LABELS: Record<SubscriptionStatus, string> = {
  active: 'Aktif',
  past_due: 'Jatuh Tempo',
  canceled: 'Dibatalkan',
  incomplete: 'Belum Lengkap',
  trialing: 'Coba Gratis',
};

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  open: 'Terjual',
  paid: 'Lunas',
  void: 'Batal',
  uncollectible: 'Tidak Dapat Ditagih',
};

export const PAYMENT_METHOD_TYPE_LABEL: Record<string, string> = {
  bank_transfer: 'Transfer Bank',
  credit_card: 'Kartu Kredit',
  e_wallet: 'Dompet Digital',
  virtual_account: 'Virtual Account',
};

export const DEFAULT_BILLING_PLANS: Array<{
  name: string;
  code: string;
  priceCents: number;
  intervalType: 'monthly' | 'yearly';
  description: string;
}> = [
  {
    name: 'Starter',
    code: 'plan_starter',
    priceCents: 9900000,
    intervalType: 'monthly',
    description: 'Untuk petani kecil',
  },
  {
    name: 'Professional',
    code: 'plan_professional',
    priceCents: 24900000,
    intervalType: 'monthly',
    description: 'Untuk pertanian menengah',
  },
  {
    name: 'Enterprise',
    code: 'plan_enterprise',
    priceCents: 74900000,
    intervalType: 'monthly',
    description: 'Untuk perkebunan besar',
  },
];

export type OfflineMapPackage = {
  id: string;
  name: string;
  regionName: string;
  boundsNorth: number;
  boundsSouth: number;
  boundsEast: number;
  boundsWest: number;
  minZoom: number;
  maxZoom: number;
  tileSize: number;
  sizeBytes: number;
  status: 'pending' | 'downloading' | 'downloaded' | 'failed';
  progress: number;
  organizationId: string;
  createdAt: string;
  updatedAt: string | null;
  downloadedAt: string | null;
};

export type OfflineMapPackageFormInput = {
  name: string;
  regionName: string;
  boundsNorth: number;
  boundsSouth: number;
  boundsEast: number;
  boundsWest: number;
  minZoom?: number;
  maxZoom?: number;
};

export type SyncConflict = {
  id: string;
  operationId: string;
  entityType: string;
  entityId: string;
  localData: string;
  serverData: string;
  resolutionStatus: 'pending' | 'resolved';
  resolutionAction?: 'keep_local' | 'overwrite_server' | 'merge';
  resolvedAt: string | null;
  createdAt: string;
  organizationId: string;
};

export type AttachmentQueueItem = {
  id: string;
  operationId: string | null;
  localUri: string;
  remotePath: string;
  mimeType: string;
  organizationId: string;
  status: 'pending' | 'uploading' | 'uploaded' | 'failed';
  retries: number;
  nextRetryAt: number;
  createdAt: string;
  uploadedAt: string | null;
  errorMessage: string | null;
};

