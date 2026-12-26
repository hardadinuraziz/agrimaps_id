import { apiClient } from './api';

export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
  role: string;
};

export type LoginResponse = {
  accessToken: string;
  user: AuthUser;
};

export const UserRole = {
  ADMIN: 'ADMIN',
  ANALYST: 'ANALYST',
  FARMER: 'FARMER',
  RETAILER: 'RETAILER',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const ROLE_SCREEN_ACCESS: Record<string, string[]> = {
  ADMIN: [
    'FieldsList', 'FieldMap', 'PolygonDraw', 'FieldDetail', 'ObservationsList',
    'ObservationForm', 'ObservationDetail', 'CropCycles', 'FarmActivities', 'Harvests',
    'Satellite', 'AIPredictions', 'FinancialDashboard', 'AdvancedMap', 'WorkforceDashboard',
    'WorkersList', 'WorkerForm', 'WorkerDetail', 'TasksList', 'TaskForm', 'TaskDetail',
    'Attendance', 'NotificationList', 'NotificationDetail', 'NotificationSettings',
    'MarketOverview', 'PriceDetail', 'PriceAlerts', 'EquipmentList', 'EquipmentDetail',
    'EquipmentForm', 'MaintenanceList',     'SubscriptionList', 'SubscriptionDetail', 'SubscriptionChangePlan', 'Subscribe', 'PaymentMethods', 'PaymentMethodForm', 'InvoiceList', 'InvoiceDetail',
    'AnalyticsDashboard', 'BillingDashboard', 'Reports', 'ReportGenerator', 'ReportDetail', 'AddOns', 'PlanChanges', 'ConflictResolution', 'OfflineMaps', 'FinancialDashboard', 'TransactionsList',
    'TransactionForm', 'TransactionDetail', 'CategoriesList', 'CategoryForm',
    'BudgetsList', 'BudgetForm', 'Settings',
  ],
  ANALYST: [
    'FieldsList', 'FieldMap', 'FieldDetail', 'ObservationsList', 'ObservationDetail',
    'CropCycles', 'FarmActivities', 'Harvests', 'Satellite', 'AIPredictions',
    'FinancialDashboard', 'AnalyticsDashboard', 'Reports', 'MarketOverview', 'PriceDetail',
    'PriceAlerts', 'EquipmentList', 'EquipmentDetail', 'InvoiceList', 'Settings',
  ],
  FARMER: [
    'FieldsList', 'FieldMap', 'FieldDetail', 'ObservationsList', 'ObservationForm',
    'CropCycles', 'FarmActivities', 'Harvests', 'FinancialDashboard', 'MarketOverview',
    'PriceDetail', 'EquipmentList', 'EquipmentDetail',     'SubscriptionList', 'SubscriptionDetail', 'SubscriptionChangePlan', 'Subscribe', 'PaymentMethods', 'PaymentMethodForm',
    'InvoiceList', 'InvoiceDetail', 'AnalyticsDashboard', 'BillingDashboard', 'AddOns', 'PlanChanges', 'Reports', 'ReportGenerator', 'ReportDetail', 'Settings',
  ],
  RETAILER: [
    'MarketOverview', 'PriceDetail', 'PriceAlerts', 'Settings',
  ],
};

export function canAccessScreen(user: AuthUser | null, screenName: string): boolean {
  if (!user) return false;
  const allowed = ROLE_SCREEN_ACCESS[user.role];
  if (!allowed) return false;
  return allowed.includes(screenName);
}

export function filterMenuItemsByRole(
  items: Array<{ screen: string; title: string; subtitle: string; icon: string }>,
  user: AuthUser | null,
) {
  if (!user) return [];
  return items.filter((item) => canAccessScreen(user, item.screen));
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const res = await apiClient.post<LoginResponse>('/auth/login', { email, password });
  await apiClient.setToken(res.accessToken);
  return res;
}

export async function logout(): Promise<void> {
  await apiClient.clearToken();
}

export async function getMe(): Promise<AuthUser> {
  return apiClient.get<AuthUser>('/auth/me');
}

export function hasRole(user: AuthUser | null, roles: string[]): boolean {
  if (!user) return false;
  return roles.includes(user.role);
}
