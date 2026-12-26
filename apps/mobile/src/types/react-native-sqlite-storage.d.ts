declare module 'react-native-sqlite-storage' {
  export interface SQLiteDatabase {
    transaction(
      worker: (tx: SQLiteTransaction) => void,
      error?: (err: any) => void,
      success?: () => void,
    ): void;
    close(success?: () => void, error?: (err: any) => void): void;
    executeSql(
      sql: string,
      params?: any[],
      success?: (tx: SQLiteTransaction, result: SQLiteResultSet) => void,
      error?: (tx: SQLiteTransaction, err: any) => void,
    ): void;
  }

  export interface SQLiteTransaction {
    executeSql(
      sql: string,
      params?: any[],
      success?: (tx: SQLiteTransaction, result: SQLiteResultSet) => void,
      error?: (tx: SQLiteTransaction, err: any) => void,
    ): void;
  }

  export interface SQLiteResultSet {
    insertId: number;
    rowsAffected: number;
    rows: SQLiteResultSetRowList;
  }

  export interface SQLiteResultSetRowList {
    length: number;
    item(index: number): any;
    [index: number]: any;
  }

  export function openDatabase(options: {
    name: string;
    version: string;
    displayName: string;
    size: number;
  }): SQLiteDatabase;

  export function deleteDatabase(
    name: string,
    success?: () => void,
    error?: (err: any) => void,
  ): void;

  const SQLiteInstance: {
    openDatabase: typeof openDatabase;
    deleteDatabase: typeof deleteDatabase;
    SQL_OK: number;
    SQL_ERROR: number;
  };

  export default SQLiteInstance;
}
