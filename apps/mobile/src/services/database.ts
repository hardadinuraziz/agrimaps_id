import SQLiteInstance, {
  SQLiteDatabase,
  SQLiteTransaction,
  SQLiteResultSet,
} from 'react-native-sqlite-storage';

const DB_NAME = 'AgrimapAI.db';
const DB_VERSION = '1.0';
const DB_DISPLAY_NAME = 'AgriMap AI Offline Database';
const DB_SIZE = 20000000; // 20MB

let db: SQLiteDatabase | null = null;

/**
 * Initializes the SQLite database and runs schema migrations.
 * Safe to call multiple times; returns the same open database connection.
 */
export async function openDatabase(): Promise<SQLiteDatabase> {
  if (db) return db;

  db = await SQLiteInstance.openDatabase({
    name: DB_NAME,
    version: DB_VERSION,
    displayName: DB_DISPLAY_NAME,
    size: DB_SIZE,
  });

  await runMigrations(db);
  return db;
}

/**
 * Closes the database connection.
 */
export async function closeDatabase(): Promise<void> {
  if (db) {
    await new Promise<void>((resolve, reject) => {
      db!.close(() => resolve(), (err: any) => reject(err));
    });
    db = null;
  }
}

/**
 * Runs all schema migrations in order. Idempotent.
 */
async function runMigrations(database: SQLiteDatabase): Promise<void> {
  const migrations = [
    // Migration 001: Initial schema
    `
    CREATE TABLE IF NOT EXISTS farms (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      organization_id TEXT NOT NULL,
      area_hectares REAL,
      created_at TEXT,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS fields (
      id TEXT PRIMARY KEY,
      farm_id TEXT NOT NULL,
      name TEXT NOT NULL,
      boundary TEXT,
      area_hectares REAL,
      crop_type TEXT,
      status TEXT,
      created_at TEXT,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (farm_id) REFERENCES farms(id)
    );

    CREATE TABLE IF NOT EXISTS field_observations (
      id TEXT PRIMARY KEY,
      field_id TEXT NOT NULL,
      observation_type TEXT NOT NULL,
      gps_lat REAL,
      gps_lon REAL,
      gps_accuracy REAL,
      photo_uri TEXT,
      notes TEXT,
      created_at TEXT,
      sync_status TEXT DEFAULT 'pending',
      FOREIGN KEY (field_id) REFERENCES fields(id)
    );

    CREATE TABLE IF NOT EXISTS pending_operations (
      id TEXT PRIMARY KEY,
      method TEXT NOT NULL,
      path TEXT NOT NULL,
      body TEXT,
      queued_at INTEGER NOT NULL,
      retries INTEGER DEFAULT 0,
      next_retry_at INTEGER NOT NULL,
      dedup_key TEXT UNIQUE NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sync_metadata (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_fields_farm_id ON fields(farm_id);
    CREATE INDEX IF NOT EXISTS idx_observations_field_id ON field_observations(field_id);
    CREATE INDEX IF NOT EXISTS idx_pending_next_retry ON pending_operations(next_retry_at);
    CREATE INDEX IF NOT EXISTS idx_pending_dedup ON pending_operations(dedup_key);
    `,

    // Migration 002: Workforce management tables
    `
    CREATE TABLE IF NOT EXISTS workers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      status TEXT DEFAULT 'active',
      hire_date TEXT,
      organization_id TEXT NOT NULL,
      created_at TEXT,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      field_id TEXT,
      worker_id TEXT,
      status TEXT DEFAULT 'pending',
      priority TEXT DEFAULT 'medium',
      due_date TEXT,
      created_at TEXT,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'pending',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (field_id) REFERENCES fields(id),
      FOREIGN KEY (worker_id) REFERENCES workers(id)
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      worker_id TEXT NOT NULL,
      check_in_time TEXT,
      check_out_time TEXT,
      date TEXT NOT NULL,
      location TEXT,
      sync_status TEXT DEFAULT 'pending',
      FOREIGN KEY (worker_id) REFERENCES workers(id)
    );

    CREATE INDEX IF NOT EXISTS idx_workers_org_id ON workers(organization_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_worker_id ON tasks(worker_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_field_id ON tasks(field_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_attendance_worker_id ON attendance(worker_id);
    CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
    `,

    // Migration 003: Notification tables
    `
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'system_announcement',
      priority TEXT NOT NULL DEFAULT 'normal',
      data TEXT,
      read_at TEXT,
      delivered_at TEXT,
      clicked_at TEXT,
      dismissed_at TEXT,
      scheduled_at TEXT,
      expires_at TEXT,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS notification_preferences (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      task_assigned INTEGER NOT NULL DEFAULT 1,
      task_reminder INTEGER NOT NULL DEFAULT 1,
      task_completed INTEGER NOT NULL DEFAULT 1,
      attendance_reminder INTEGER NOT NULL DEFAULT 1,
      weather_alert INTEGER NOT NULL DEFAULT 1,
      crop_alert INTEGER NOT NULL DEFAULT 1,
      system_announcement INTEGER NOT NULL DEFAULT 1,
      sync_complete INTEGER NOT NULL DEFAULT 1,
      sync_error INTEGER NOT NULL DEFAULT 1,
      push_enabled INTEGER NOT NULL DEFAULT 1,
      email_enabled INTEGER NOT NULL DEFAULT 0,
      quiet_hours_start TEXT,
      quiet_hours_end TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0,
      UNIQUE (organization_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_org_id ON notifications(organization_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_read_at ON notifications(read_at);
    CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
    CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);
    CREATE INDEX IF NOT EXISTS idx_notifications_sync_status ON notifications(sync_status);
    `,

    // Migration 004: Financial tracking tables
    `
    CREATE TABLE IF NOT EXISTS financial_categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'expense',
      color TEXT DEFAULT '#6b7280',
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS financial_transactions (
      id TEXT PRIMARY KEY,
      category_id TEXT,
      type TEXT NOT NULL DEFAULT 'expense',
      amount_cents INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'IDR',
      description TEXT,
      notes TEXT,
      transaction_date TEXT NOT NULL,
      reference_id TEXT,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'pending',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (category_id) REFERENCES financial_categories(id)
    );

    CREATE TABLE IF NOT EXISTS financial_budgets (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      amount_cents INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'IDR',
      period_start TEXT NOT NULL,
      period_end TEXT NOT NULL,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (category_id) REFERENCES financial_categories(id)
    );

    CREATE INDEX IF NOT EXISTS idx_financial_categories_org_id ON financial_categories(organization_id);
    CREATE INDEX IF NOT EXISTS idx_financial_transactions_category_id ON financial_transactions(category_id);
    CREATE INDEX IF NOT EXISTS idx_financial_transactions_type ON financial_transactions(type);
    CREATE INDEX IF NOT EXISTS idx_financial_transactions_date ON financial_transactions(transaction_date);
    CREATE INDEX IF NOT EXISTS idx_financial_transactions_org_id ON financial_transactions(organization_id);
    CREATE INDEX IF NOT EXISTS idx_financial_transactions_sync_status ON financial_transactions(sync_status);
    CREATE INDEX IF NOT EXISTS idx_financial_budgets_category_id ON financial_budgets(category_id);
    CREATE INDEX IF NOT EXISTS idx_financial_budgets_org_id ON financial_budgets(organization_id);
    `,

    // Migration 005: Market prices and commodity tracking tables
    `
    CREATE TABLE IF NOT EXISTS market_commodities (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      commodity_code TEXT NOT NULL UNIQUE,
      unit TEXT NOT NULL DEFAULT 'kg',
      category TEXT NOT NULL DEFAULT 'crops',
      is_active INTEGER NOT NULL DEFAULT 1,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS market_prices (
      id TEXT PRIMARY KEY,
      commodity_id TEXT NOT NULL,
      price_cents INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'IDR',
      price_date TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'market',
      change_cents INTEGER DEFAULT 0,
      change_percent REAL DEFAULT 0,
      volume INTEGER,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (commodity_id) REFERENCES market_commodities(id)
    );

    CREATE TABLE IF NOT EXISTS price_alerts (
      id TEXT PRIMARY KEY,
      commodity_id TEXT NOT NULL,
      threshold_type TEXT NOT NULL DEFAULT 'above',
      threshold_cents INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'IDR',
      is_active INTEGER NOT NULL DEFAULT 1,
      triggered_at TEXT,
      organization_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (commodity_id) REFERENCES market_commodities(id)
    );

    CREATE INDEX IF NOT EXISTS idx_market_commodities_org_id ON market_commodities(organization_id);
    CREATE INDEX IF NOT EXISTS idx_market_prices_commodity_id ON market_prices(commodity_id);
    CREATE INDEX IF NOT EXISTS idx_market_prices_date ON market_prices(price_date);
    CREATE INDEX IF NOT EXISTS idx_market_prices_org_id ON market_prices(organization_id);
    CREATE INDEX IF NOT EXISTS idx_price_alerts_commodity_id ON price_alerts(commodity_id);
    CREATE INDEX IF NOT EXISTS idx_price_alerts_active ON price_alerts(is_active);
    CREATE INDEX IF NOT EXISTS idx_price_alerts_org_id ON price_alerts(organization_id);
    `,

    // Migration 006: Equipment and asset management tables
    `
    CREATE TABLE IF NOT EXISTS equipment (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      equipment_code TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL DEFAULT 'tractor',
      category TEXT NOT NULL DEFAULT 'machinery',
      brand TEXT,
      model TEXT,
      serial_number TEXT,
      purchase_date TEXT,
      purchase_price_cents INTEGER,
      currency TEXT DEFAULT 'IDR',
      status TEXT NOT NULL DEFAULT 'active',
      condition_rating TEXT NOT NULL DEFAULT 'good',
      location TEXT,
      assigned_worker_id TEXT,
      assigned_field_id TEXT,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS equipment_maintenance (
      id TEXT PRIMARY KEY,
      equipment_id TEXT NOT NULL,
      maintenance_type TEXT NOT NULL DEFAULT 'routine',
      description TEXT NOT NULL,
      maintenance_date TEXT NOT NULL,
      next_due_date TEXT,
      cost_cents INTEGER DEFAULT 0,
      currency TEXT DEFAULT 'IDR',
      performed_by TEXT,
      notes TEXT,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (equipment_id) REFERENCES equipment(id)
    );

    CREATE TABLE IF NOT EXISTS equipment_usage_logs (
      id TEXT PRIMARY KEY,
      equipment_id TEXT NOT NULL,
      worker_id TEXT,
      field_id TEXT,
      start_time TEXT NOT NULL,
      end_time TEXT,
      hours_used REAL DEFAULT 0,
      fuel_used_liters REAL,
      activity_description TEXT,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'pending',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (equipment_id) REFERENCES equipment(id)
    );

    CREATE INDEX IF NOT EXISTS idx_equipment_org_id ON equipment(organization_id);
    CREATE INDEX IF NOT EXISTS idx_equipment_status ON equipment(status);
    CREATE INDEX IF NOT EXISTS idx_equipment_type ON equipment(type);
    CREATE INDEX IF NOT EXISTS idx_equipment_assigned_worker ON equipment(assigned_worker_id);
    CREATE INDEX IF NOT EXISTS idx_equipment_assigned_field ON equipment(assigned_field_id);
    CREATE INDEX IF NOT EXISTS idx_equipment_maintenance_equipment_id ON equipment_maintenance(equipment_id);
    CREATE INDEX IF NOT EXISTS idx_equipment_maintenance_date ON equipment_maintenance(maintenance_date);
    CREATE INDEX IF NOT EXISTS idx_equipment_usage_equipment_id ON equipment_usage_logs(equipment_id);
    CREATE INDEX IF NOT EXISTS idx_equipment_usage_date ON equipment_usage_logs(start_time);
    `,

    // Migration 007: Market intelligence / crop management tables
    `
    CREATE TABLE IF NOT EXISTS satellite_observations (
      id TEXT PRIMARY KEY,
      capture_date TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'satellite',
      ndvi REAL,
      cloud_cover REAL,
      status TEXT NOT NULL DEFAULT 'READY',
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS ai_predictions (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      confidence REAL,
      result TEXT,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS crop_cycles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'planning',
      planting_date TEXT,
      expected_harvest TEXT,
      field_id TEXT,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (field_id) REFERENCES fields(id)
    );

    CREATE TABLE IF NOT EXISTS farm_activities (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      activity_date TEXT NOT NULL,
      description TEXT,
      field_id TEXT,
      worker_id TEXT,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (field_id) REFERENCES fields(id),
      FOREIGN KEY (worker_id) REFERENCES workers(id)
    );

    CREATE TABLE IF NOT EXISTS harvests (
      id TEXT PRIMARY KEY,
      harvest_date TEXT NOT NULL,
      harvest_quantity REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT 'kg',
      quality_grade TEXT NOT NULL DEFAULT 'A',
      field_id TEXT,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (field_id) REFERENCES fields(id)
    );

    CREATE INDEX IF NOT EXISTS idx_satellite_observations_org_id ON satellite_observations(organization_id);
    CREATE INDEX IF NOT EXISTS idx_satellite_observations_capture_date ON satellite_observations(capture_date);
    CREATE INDEX IF NOT EXISTS idx_ai_predictions_org_id ON ai_predictions(organization_id);
    CREATE INDEX IF NOT EXISTS idx_ai_predictions_type ON ai_predictions(type);
    CREATE INDEX IF NOT EXISTS idx_crop_cycles_org_id ON crop_cycles(organization_id);
    CREATE INDEX IF NOT EXISTS idx_crop_cycles_field_id ON crop_cycles(field_id);
    CREATE INDEX IF NOT EXISTS idx_farm_activities_org_id ON farm_activities(organization_id);
    CREATE INDEX IF NOT EXISTS idx_farm_activities_field_id ON farm_activities(field_id);
    CREATE INDEX IF NOT EXISTS idx_farm_activities_date ON farm_activities(activity_date);
    CREATE INDEX IF NOT EXISTS idx_harvests_org_id ON harvests(organization_id);
    CREATE INDEX IF NOT EXISTS idx_harvests_field_id ON harvests(field_id);
    `,

    // Migration 008: Billing and payments tables
    `
    CREATE TABLE IF NOT EXISTS billing_plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      description TEXT,
      price_cents INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'IDR',
      interval_type TEXT NOT NULL DEFAULT 'monthly',
      interval_count INTEGER NOT NULL DEFAULT 1,
      is_active INTEGER NOT NULL DEFAULT 1,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      plan_id TEXT NOT NULL,
      organization_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      current_period_start TEXT NOT NULL,
      current_period_end TEXT NOT NULL,
      cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
      canceled_at TEXT,
      trial_start TEXT,
      trial_end TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (plan_id) REFERENCES billing_plans(id)
    );

    CREATE TABLE IF NOT EXISTS payment_methods (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'bank_transfer',
      provider TEXT NOT NULL,
      account_number TEXT,
      account_name TEXT,
      is_default INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      invoice_number TEXT NOT NULL UNIQUE,
      subscription_id TEXT,
      organization_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      subtotal_cents INTEGER NOT NULL DEFAULT 0,
      tax_cents INTEGER NOT NULL DEFAULT 0,
      total_cents INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'IDR',
      due_date TEXT,
      paid_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (subscription_id) REFERENCES subscriptions(id)
    );

    CREATE TABLE IF NOT EXISTS invoice_line_items (
      id TEXT PRIMARY KEY,
      invoice_id TEXT NOT NULL,
      description TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price_cents INTEGER NOT NULL DEFAULT 0,
      total_cents INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id)
    );

    CREATE INDEX IF NOT EXISTS idx_billing_plans_org_id ON billing_plans(organization_id);
    CREATE INDEX IF NOT EXISTS idx_billing_plans_code ON billing_plans(code);
    CREATE INDEX IF NOT EXISTS idx_subscriptions_org_id ON subscriptions(organization_id);
    CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
    CREATE INDEX IF NOT EXISTS idx_subscriptions_plan_id ON subscriptions(plan_id);
    CREATE INDEX IF NOT EXISTS idx_payment_methods_org_id ON payment_methods(organization_id);
    CREATE INDEX IF NOT EXISTS idx_payment_methods_default ON payment_methods(is_default);
    CREATE INDEX IF NOT EXISTS idx_invoices_org_id ON invoices(organization_id);
    CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
    CREATE INDEX IF NOT EXISTS idx_invoices_due_date ON invoices(due_date);
    CREATE INDEX IF NOT EXISTS idx_invoice_line_items_invoice_id ON invoice_line_items(invoice_id);
    `,
    // Migration 009: Conflict resolution and attachment queue
    `
    CREATE TABLE IF NOT EXISTS sync_conflicts (
      id TEXT PRIMARY KEY,
      operation_id TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      local_data TEXT NOT NULL,
      server_data TEXT NOT NULL,
      resolution_status TEXT NOT NULL DEFAULT 'pending',
      resolution_action TEXT,
      resolved_at TEXT,
      created_at TEXT NOT NULL,
      organization_id TEXT NOT NULL,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_sync_conflicts_org_id ON sync_conflicts(organization_id);
    CREATE INDEX IF NOT EXISTS idx_sync_conflicts_status ON sync_conflicts(resolution_status);
    CREATE INDEX IF NOT EXISTS idx_sync_conflicts_entity ON sync_conflicts(entity_type, entity_id);

    CREATE TABLE IF NOT EXISTS attachment_queue (
      id TEXT PRIMARY KEY,
      operation_id TEXT,
      local_uri TEXT NOT NULL,
      remote_path TEXT NOT NULL,
      mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
      organization_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      retries INTEGER NOT NULL DEFAULT 0,
      next_retry_at INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      uploaded_at TEXT,
      error_message TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_attachment_queue_org_id ON attachment_queue(organization_id);
    CREATE INDEX IF NOT EXISTS idx_attachment_queue_status ON attachment_queue(status);

    CREATE TABLE IF NOT EXISTS offline_map_packages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      region_name TEXT NOT NULL,
      bounds_north REAL NOT NULL,
      bounds_south REAL NOT NULL,
      bounds_east REAL NOT NULL,
      bounds_west REAL NOT NULL,
      min_z INTEGER NOT NULL DEFAULT 0,
      max_z INTEGER NOT NULL DEFAULT 18,
      tile_size INTEGER NOT NULL DEFAULT 256,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      progress INTEGER NOT NULL DEFAULT 0,
      organization_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      downloaded_at TEXT,
      sync_status TEXT DEFAULT 'synced',
      sync_version INTEGER DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_offline_map_packages_org_id ON offline_map_packages(organization_id);
    CREATE INDEX IF NOT EXISTS idx_offline_map_packages_status ON offline_map_packages(status);
    `,
  ];

  for (const migration of migrations) {
    await execSql(database, migration);
  }
}

/**
 * Executes a SQL statement without parameters.
 */
function execSql(
  database: SQLiteDatabase,
  sql: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    database.transaction(
      (tx: SQLiteTransaction) => {
        tx.executeSql(sql, [], () => resolve(), (_, err: any) => reject(err));
      },
      (err: any) => reject(err),
    );
  });
}

/**
 * Executes a parameterized SQL statement and returns rows.
 */
export function querySql(
  database: SQLiteDatabase,
  sql: string,
  params: unknown[] = [],
): Promise<Array<Record<string, unknown>>> {
  return new Promise((resolve, reject) => {
    database.transaction(
      (tx: SQLiteTransaction) => {
        tx.executeSql(
          sql,
          params,
          (_, result: SQLiteResultSet) => {
            const rows: Array<Record<string, unknown>> = [];
            for (let i = 0; i < result.rows.length; i++) {
              rows.push(result.rows.item(i));
            }
            resolve(rows);
          },
          (_, err: any) => reject(err),
        );
      },
      (err: any) => reject(err),
    );
  });
}

/**
 * Executes a parameterized SQL statement (insert/update/delete) and returns the insertId.
 */
export function mutateSql(
  database: SQLiteDatabase,
  sql: string,
  params: unknown[] = [],
): Promise<number> {
  return new Promise((resolve, reject) => {
    database.transaction(
      (tx: SQLiteTransaction) => {
        tx.executeSql(
          sql,
          params,
          (_, result: SQLiteResultSet) => resolve(result.insertId ?? 0),
          (_, err: any) => reject(err),
        );
      },
      (err: any) => reject(err),
    );
  });
}

export { SQLiteInstance };
