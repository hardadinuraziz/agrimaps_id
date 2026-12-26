declare const process: { env: Record<string, string | undefined> } | undefined;

export const API_BASE_URL = (typeof process !== 'undefined' && process?.env?.API_BASE_URL) || 'http://10.0.2.2:3000';

export const STORAGE_KEYS = {
  AUTH_TOKEN: '@agrimap/auth_token',
  ORG_ID: '@agrimap/org_id',
  USER: '@agrimap/user',
  THEME: '@agrimap/theme',
};

export const ROLES = {
  PLATFORM_SUPER_ADMIN: 'PLATFORM_SUPER_ADMIN',
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
  FARM_MANAGER: 'FARM_MANAGER',
  AGRONOMIST: 'AGRONOMIST',
  FIELD_WORKER: 'FIELD_WORKER',
  FINANCE: 'FINANCE',
  VIEWER: 'VIEWER',
} as const;

export const CURRENCIES = ['IDR', 'USD', 'SGD', 'EUR'];

export const STATUS_COLORS = {
  ACTIVE: '#22c55e',
  INACTIVE: '#94a3b8',
  PENDING: '#f59e0b',
  COMPLETED: '#22c55e',
  FAILED: '#ef4444',
  DRAFT: '#94a3b8',
  PUBLISHED: '#22c55e',
  ARCHIVED: '#64748b',
};
