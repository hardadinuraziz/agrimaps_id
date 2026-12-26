export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  FieldsList: { organizationId: string };
  FieldMap: { fieldId: string; fieldName: string };
  PolygonDraw: { farmId: string; fieldId?: string };
  FieldDetail: { fieldId: string };
  ObservationsList: { fieldId: string; fieldName: string };
  ObservationForm: { fieldId: string; fieldName: string };
  ObservationDetail: { observationId: string };
  AdvancedMap: undefined;
  WorkforceDashboard: undefined;
  WorkersList: undefined;
  WorkerForm: undefined;
  WorkerDetail: { workerId: string };
  TasksList: undefined;
  TaskForm: undefined;
  TaskDetail: { taskId: string };
  Attendance: undefined;
  NotificationList: undefined;
  NotificationDetail: { notificationId: string };
  NotificationSettings: undefined;
  FinancialDashboard: undefined;
  TransactionsList: undefined;
  TransactionForm: undefined;
  TransactionDetail: { transactionId: string };
  CategoriesList: undefined;
  CategoryForm: { categoryId?: string };
  BudgetsList: undefined;
  BudgetForm: { budgetId?: string };
  MarketOverview: undefined;
  PriceDetail: { commodityId: string };
  PriceAlerts: undefined;
  EquipmentList: undefined;
  EquipmentDetail: { equipmentId: string };
  EquipmentForm: undefined;
  MaintenanceList: { equipmentId: string };
  CropCycles: undefined;
  FarmActivities: undefined;
  Harvests: undefined;
  Satellite: undefined;
  AIPredictions: undefined;
  FinanceOverview: undefined;
  Expenses: undefined;
  SubscriptionList: undefined;
  SubscriptionDetail: { subscriptionId: string };
  SubscriptionChangePlan: { subscriptionId: string };
  Subscribe: undefined;
  PaymentMethods: undefined;
  PaymentMethodForm: { paymentMethodId?: string };
  InvoiceList: undefined;
  InvoiceDetail: { invoiceId: string };
  AnalyticsDashboard: undefined;
  BillingDashboard: undefined;
  Reports: undefined;
  ReportGenerator: undefined;
  ReportDetail: { reportId: string; type: string; generatedAt: string; summary: any; data: any };
  AddOns: { subscriptionId: string };
  PlanChanges: { subscriptionId: string };
  ConflictResolution: undefined;
  OfflineMaps: undefined;
};

export type LatLng = {
  latitude: number;
  longitude: number;
};

export type Polygon = LatLng[];

export type Field = {
  id: string;
  name: string;
  fieldCode?: string | null;
  cropType?: string | null;
  areaHectares?: number | string | null;
  perimeterMeters?: number | string | null;
  status: string;
  boundary?: Polygon | null;
};

export type MeasurementResult = {
  areaHectares: number;
  perimeterMeters: number;
  centroid: LatLng;
  geodesicArea: number;
  isApproximation: boolean;
};
