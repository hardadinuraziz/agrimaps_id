import { openDatabase } from 'react-native-sqlite-storage';

const db = openDatabase({ name: 'agrimap.db', version: '1.0', displayName: 'AgriMap AI Database', size: 20000000 });

export function getDb() {
  return db;
}

export async function initDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    db.transaction((tx) => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS outbox (
          operation_id TEXT PRIMARY KEY,
          entity_type TEXT NOT NULL,
          entity_id TEXT NOT NULL,
          organization_id TEXT NOT NULL,
          operation_type TEXT NOT NULL,
          payload TEXT NOT NULL,
          base_version INTEGER,
          created_at TEXT NOT NULL,
          retry_count INTEGER DEFAULT 0,
          status TEXT DEFAULT 'PENDING'
        )`,
        [],
        () => resolve(),
        (_, err) => { reject(err); return false; }
      );
    });
  });
}
