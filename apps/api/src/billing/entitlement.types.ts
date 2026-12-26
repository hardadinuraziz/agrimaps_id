export const EntitlementKeys = {
  FARMS_MAX_COUNT: 'farms.max_count',
  FIELDS_MAX_COUNT: 'fields.max_count',
  ORGANIZATION_MAX_MEMBERS: 'organization.max_members',
  GIS_BASIC: 'gis.basic',
  GIS_ADVANCED: 'gis.advanced',
  SATELLITE_IMAGERY: 'satellite.imagery',
  SATELLITE_PROCESSING_QUOTA: 'satellite.processing_quota',
  NDVI_ANALYTICS: 'ndvi.analytics',
  AI_RECOMMENDATIONS: 'ai.recommendations',
  REPORTS_ADVANCED: 'reports.advanced',
  STORAGE_MAX_GB: 'storage.max_gb',
  API_ACCESS: 'api.access',
  FINANCE_BANKING: 'finance.banking',
  FINANCE_RECONCILIATION: 'finance.reconciliation',
  FINANCE_MULTI_CURRENCY: 'finance.multi_currency',
  FINANCE_CRYPTO: 'finance.crypto',
  FINANCE_AI: 'finance.ai',
  FINANCE_ACCOUNTS_MAX_COUNT: 'finance.accounts.max_count',
  AI_CREDITS: 'ai.credits',
} as const;

export type EntitlementKey = (typeof EntitlementKeys)[keyof typeof EntitlementKeys];

export type EntitlementCheck = {
  key: EntitlementKey;
  allowed: boolean;
  currentUsage?: number;
  limit?: number | null;
  reason?: string;
};

export type EntitlementResolution = {
  userId?: string;
  organizationId?: string;
  plan: string;
  status: string;
  entitlements: EntitlementCheck[];
  allAllowed: boolean;
};

export type UsageReservation = {
  subscriptionId: string;
  metric: string;
  quantity: number;
  reservedAt: Date;
  expiresAt: Date;
};
