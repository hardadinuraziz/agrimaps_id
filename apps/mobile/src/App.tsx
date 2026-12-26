import '../global.css';
import React, { useState, useEffect, useCallback } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'react-native';
import { ThemeProvider } from './theme/ThemeProvider';
import { getMe } from './services/auth';
import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import FieldsListScreen from './screens/FieldsListScreen';
import FieldMapScreen from './screens/FieldMapScreen';
import PolygonDrawScreen from './screens/PolygonDrawScreen';
import FieldDetailScreen from './screens/FieldDetailScreen';
import ObservationsListScreen from './screens/ObservationsListScreen';
import ObservationFormScreen from './screens/ObservationFormScreen';
import ObservationDetailScreen from './screens/ObservationDetailScreen';
import CropCyclesScreen from './screens/CropCyclesScreen';
import FarmActivitiesScreen from './screens/FarmActivitiesScreen';
import HarvestsScreen from './screens/HarvestsScreen';
import SatelliteScreen from './screens/SatelliteScreen';
import AIPredictionsScreen from './screens/AIPredictionsScreen';
import FinanceOverviewScreen from './screens/FinanceOverviewScreen';
import ExpensesScreen from './screens/ExpensesScreen';
import SubscriptionListScreen from './screens/SubscriptionListScreen';
import SubscriptionDetailScreen from './screens/SubscriptionDetailScreen';
import SubscriptionChangePlanScreen from './screens/SubscriptionChangePlanScreen';
import SubscribeScreen from './screens/SubscribeScreen';
import PaymentMethodsScreen from './screens/PaymentMethodsScreen';
import PaymentMethodFormScreen from './screens/PaymentMethodFormScreen';
import InvoiceListScreen from './screens/InvoiceListScreen';
import InvoiceDetailScreen from './screens/InvoiceDetailScreen';
import AnalyticsDashboardScreen from './screens/AnalyticsDashboardScreen';
import BillingDashboardScreen from './screens/BillingDashboardScreen';
import ReportsScreen from './screens/ReportsScreen';
import ReportGeneratorScreen from './screens/ReportGeneratorScreen';
import ReportDetailScreen from './screens/ReportDetailScreen';
import AddOnsScreen from './screens/AddOnsScreen';
import PlanChangesScreen from './screens/PlanChangesScreen';
import ConflictResolutionScreen from './screens/ConflictResolutionScreen';
import OfflineMapsScreen from './screens/OfflineMapsScreen';
import AdvancedMapScreen from './screens/AdvancedMapScreen';
import WorkforceDashboardScreen from './screens/WorkforceDashboardScreen';
import WorkersListScreen from './screens/WorkersListScreen';
import WorkerFormScreen from './screens/WorkerFormScreen';
import WorkerDetailScreen from './screens/WorkerDetailScreen';
import TasksListScreen from './screens/TasksListScreen';
import TaskFormScreen from './screens/TaskFormScreen';
import TaskDetailScreen from './screens/TaskDetailScreen';
import AttendanceScreen from './screens/AttendanceScreen';
import NotificationListScreen from './screens/NotificationListScreen';
import NotificationDetailScreen from './screens/NotificationDetailScreen';
import NotificationSettingsScreen from './screens/NotificationSettingsScreen';
import FinancialDashboardScreen from './screens/FinancialDashboardScreen';
import TransactionsListScreen from './screens/TransactionsListScreen';
import TransactionFormScreen from './screens/TransactionFormScreen';
import TransactionDetailScreen from './screens/TransactionDetailScreen';
import CategoriesListScreen from './screens/CategoriesListScreen';
import CategoryFormScreen from './screens/CategoryFormScreen';
import BudgetsListScreen from './screens/BudgetsListScreen';
import BudgetFormScreen from './screens/BudgetFormScreen';
import MarketOverviewScreen from './screens/MarketOverviewScreen';
import PriceDetailScreen from './screens/PriceDetailScreen';
import PriceAlertsScreen from './screens/PriceAlertsScreen';
import EquipmentListScreen from './screens/EquipmentListScreen';
import EquipmentDetailScreen from './screens/EquipmentDetailScreen';
import EquipmentFormScreen from './screens/EquipmentFormScreen';
import MaintenanceListScreen from './screens/MaintenanceListScreen';
import { canAccessScreen } from './services/auth';
import { SyncStatusIndicator } from './components/ui/SyncStatusIndicator';
import { useSyncStatus } from './hooks/useSyncStatus';
import type { RootStackParamList } from './types/navigation';

const Stack = createNativeStackNavigator<RootStackParamList>();

function AuthenticatedStack({ user }: { user: any }) {
  const HomeScreenWithUser = (props: any) => <HomeScreen {...props} user={user} />;
  const accessibleScreens = (screenName: string) => canAccessScreen(user, screenName);

  return (
    <>
      <Stack.Screen name="Home" component={HomeScreenWithUser} options={{ headerShown: false }} />
      {accessibleScreens('FieldsList') && (
        <Stack.Screen name="FieldsList" component={FieldsListScreen} />
      )}
      {accessibleScreens('FieldMap') && (
        <Stack.Screen name="FieldMap" component={FieldMapScreen} />
      )}
      {accessibleScreens('PolygonDraw') && (
        <Stack.Screen name="PolygonDraw" component={PolygonDrawScreen} />
      )}
      {accessibleScreens('FieldDetail') && (
        <Stack.Screen name="FieldDetail" component={FieldDetailScreen} />
      )}
      {accessibleScreens('ObservationsList') && (
        <Stack.Screen name="ObservationsList" component={ObservationsListScreen} />
      )}
      {accessibleScreens('ObservationForm') && (
        <Stack.Screen name="ObservationForm" component={ObservationFormScreen} />
      )}
      {accessibleScreens('ObservationDetail') && (
        <Stack.Screen name="ObservationDetail" component={ObservationDetailScreen} />
      )}
      {accessibleScreens('CropCycles') && (
        <Stack.Screen name="CropCycles" component={CropCyclesScreen} />
      )}
      {accessibleScreens('FarmActivities') && (
        <Stack.Screen name="FarmActivities" component={FarmActivitiesScreen} />
      )}
      {accessibleScreens('Harvests') && (
        <Stack.Screen name="Harvests" component={HarvestsScreen} />
      )}
      {accessibleScreens('Satellite') && (
        <Stack.Screen name="Satellite" component={SatelliteScreen} />
      )}
      {accessibleScreens('AIPredictions') && (
        <Stack.Screen name="AIPredictions" component={AIPredictionsScreen} />
      )}
      {accessibleScreens('FinanceOverview') && (
        <Stack.Screen name="FinanceOverview" component={FinanceOverviewScreen} />
      )}
      {accessibleScreens('Expenses') && (
        <Stack.Screen name="Expenses" component={ExpensesScreen} />
      )}
      {accessibleScreens('SubscriptionList') && (
        <Stack.Screen name="SubscriptionList" component={SubscriptionListScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('PaymentMethods') && (
        <Stack.Screen name="PaymentMethods" component={PaymentMethodsScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('PaymentMethodForm') && (
        <Stack.Screen name="PaymentMethodForm" component={PaymentMethodFormScreen} />
      )}
      {accessibleScreens('InvoiceList') && (
        <Stack.Screen name="InvoiceList" component={InvoiceListScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('InvoiceDetail') && (
        <Stack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
      )}
      {accessibleScreens('SubscriptionDetail') && (
        <Stack.Screen name="SubscriptionDetail" component={SubscriptionDetailScreen} />
      )}
      {accessibleScreens('SubscriptionChangePlan') && (
        <Stack.Screen name="SubscriptionChangePlan" component={SubscriptionChangePlanScreen} />
      )}
      {accessibleScreens('Subscribe') && (
        <Stack.Screen name="Subscribe" component={SubscribeScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('AnalyticsDashboard') && (
        <Stack.Screen name="AnalyticsDashboard" component={AnalyticsDashboardScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('BillingDashboard') && (
        <Stack.Screen name="BillingDashboard" component={BillingDashboardScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('AddOns') && (
        <Stack.Screen name="AddOns" component={AddOnsScreen} />
      )}
      {accessibleScreens('PlanChanges') && (
        <Stack.Screen name="PlanChanges" component={PlanChangesScreen} />
      )}
      {accessibleScreens('Reports') && (
        <Stack.Screen name="Reports" component={ReportsScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('ReportGenerator') && (
        <Stack.Screen name="ReportGenerator" component={ReportGeneratorScreen} />
      )}
      {accessibleScreens('ReportDetail') && (
        <Stack.Screen name="ReportDetail" component={ReportDetailScreen} />
      )}
      {accessibleScreens('ConflictResolution') && (
        <Stack.Screen name="ConflictResolution" component={ConflictResolutionScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('OfflineMaps') && (
        <Stack.Screen name="OfflineMaps" component={OfflineMapsScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('AdvancedMap') && (
        <Stack.Screen name="AdvancedMap" component={AdvancedMapScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('WorkforceDashboard') && (
        <Stack.Screen name="WorkforceDashboard" component={WorkforceDashboardScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('WorkersList') && (
        <Stack.Screen name="WorkersList" component={WorkersListScreen} />
      )}
      {accessibleScreens('WorkerForm') && (
        <Stack.Screen name="WorkerForm" component={WorkerFormScreen} />
      )}
      {accessibleScreens('WorkerDetail') && (
        <Stack.Screen name="WorkerDetail" component={WorkerDetailScreen} />
      )}
      {accessibleScreens('TasksList') && (
        <Stack.Screen name="TasksList" component={TasksListScreen} />
      )}
      {accessibleScreens('TaskForm') && (
        <Stack.Screen name="TaskForm" component={TaskFormScreen} />
      )}
      {accessibleScreens('TaskDetail') && (
        <Stack.Screen name="TaskDetail" component={TaskDetailScreen} />
      )}
      {accessibleScreens('Attendance') && (
        <Stack.Screen name="Attendance" component={AttendanceScreen} />
      )}
      {accessibleScreens('NotificationList') && (
        <Stack.Screen name="NotificationList" component={NotificationListScreen} />
      )}
      {accessibleScreens('NotificationDetail') && (
        <Stack.Screen name="NotificationDetail" component={NotificationDetailScreen} />
      )}
      {accessibleScreens('NotificationSettings') && (
        <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
      )}
      {accessibleScreens('FinancialDashboard') && (
        <Stack.Screen name="FinancialDashboard" component={FinancialDashboardScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('TransactionsList') && (
        <Stack.Screen name="TransactionsList" component={TransactionsListScreen} />
      )}
      {accessibleScreens('TransactionForm') && (
        <Stack.Screen name="TransactionForm" component={TransactionFormScreen} />
      )}
      {accessibleScreens('TransactionDetail') && (
        <Stack.Screen name="TransactionDetail" component={TransactionDetailScreen} />
      )}
      {accessibleScreens('CategoriesList') && (
        <Stack.Screen name="CategoriesList" component={CategoriesListScreen} />
      )}
      {accessibleScreens('CategoryForm') && (
        <Stack.Screen name="CategoryForm" component={CategoryFormScreen} />
      )}
      {accessibleScreens('BudgetsList') && (
        <Stack.Screen name="BudgetsList" component={BudgetsListScreen} />
      )}
      {accessibleScreens('BudgetForm') && (
        <Stack.Screen name="BudgetForm" component={BudgetFormScreen} />
      )}
      {accessibleScreens('MarketOverview') && (
        <Stack.Screen name="MarketOverview" component={MarketOverviewScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('PriceDetail') && (
        <Stack.Screen name="PriceDetail" component={PriceDetailScreen} />
      )}
      {accessibleScreens('PriceAlerts') && (
        <Stack.Screen name="PriceAlerts" component={PriceAlertsScreen} />
      )}
      {accessibleScreens('EquipmentList') && (
        <Stack.Screen name="EquipmentList" component={EquipmentListScreen} options={{ headerShown: false }} />
      )}
      {accessibleScreens('EquipmentDetail') && (
        <Stack.Screen name="EquipmentDetail" component={EquipmentDetailScreen} />
      )}
      {accessibleScreens('EquipmentForm') && (
        <Stack.Screen name="EquipmentForm" component={EquipmentFormScreen} />
      )}
      {accessibleScreens('MaintenanceList') && (
        <Stack.Screen name="MaintenanceList" component={MaintenanceListScreen} />
      )}
    </>
  );
}

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const sync = useSyncStatus();

  useEffect(() => {
    let mounted = true;
    getMe()
      .then((u) => {
        if (mounted) setUser(u);
      })
      .catch(() => {
        if (mounted) setUser(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    // Initialize background sync when app becomes active
    const handleAppStateChange = async () => {
      if (user) {
        await sync.refreshMetadata();
      }
    };

    return () => {
      mounted = false;
    };
  }, [user, sync.refreshMetadata]);

  if (loading) return null;

  return (
    <ThemeProvider>
      <StatusBar barStyle="default" />
      <NavigationContainer>
        <Stack.Navigator initialRouteName={user ? 'Home' : 'Login'}>
          {user ? (
            <>
              {AuthenticatedStack({ user })}
            </>
          ) : (
            <Stack.Screen name="Login">
              {(props: any) => <LoginScreen {...props} onLogin={setUser} />}
            </Stack.Screen>
          )}
        </Stack.Navigator>
      </NavigationContainer>
      <SyncStatusIndicator
        status={sync.status}
        pendingCount={sync.pendingCount}
        lastError={sync.lastError}
        onRetry={sync.sync}
        lastSyncAt={sync.lastSyncAt}
      />
    </ThemeProvider>
  );
}
