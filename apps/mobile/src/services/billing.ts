import {
  billingPlanRepository,
  subscriptionRepository,
  paymentMethodRepository,
  invoiceRepository,
  invoiceLineItemRepository,
} from './repositories';
import { apiClient } from './api';
import type {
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
} from '../types/offline';
import { formatMoney } from './finance';

export { formatMoney };

/**
 * Billing plan service.
 */
export async function getBillingPlans(
  organizationId: string,
): Promise<OfflineBillingPlan[]> {
  return billingPlanRepository.getAll(organizationId);
}

export async function getBillingPlanById(
  id: string,
): Promise<OfflineBillingPlan | null> {
  return billingPlanRepository.getById(id);
}

export async function createBillingPlan(
  input: BillingPlanFormInput,
  organizationId: string,
): Promise<string> {
  return billingPlanRepository.create(input, organizationId);
}

export async function markBillingPlanSynced(
  id: string,
  version: number,
): Promise<void> {
  await billingPlanRepository.markSynced(id, version);
}

/**
 * Subscription service.
 */
export async function getSubscriptions(
  organizationId: string,
): Promise<OfflineSubscription[]> {
  return subscriptionRepository.getAll(organizationId);
}

export async function getSubscriptionById(
  id: string,
): Promise<OfflineSubscription | null> {
  return subscriptionRepository.getById(id);
}

export async function createSubscription(
  input: SubscriptionFormInput,
  organizationId: string,
): Promise<string> {
  return subscriptionRepository.create(input, organizationId);
}

export async function markSubscriptionSynced(
  id: string,
  version: number,
): Promise<void> {
  await subscriptionRepository.markSynced(id, version);
}

/**
 * Payment method service.
 */
export async function getPaymentMethods(
  organizationId: string,
): Promise<OfflinePaymentMethod[]> {
  return paymentMethodRepository.getAll(organizationId);
}

export async function getPaymentMethodById(
  id: string,
): Promise<OfflinePaymentMethod | null> {
  return paymentMethodRepository.getById(id);
}

export async function createPaymentMethod(
  input: PaymentMethodFormInput,
  organizationId: string,
): Promise<string> {
  return paymentMethodRepository.create(input, organizationId);
}

export async function markPaymentMethodSynced(
  id: string,
  version: number,
): Promise<void> {
  await paymentMethodRepository.markSynced(id, version);
}

export async function setDefaultPaymentMethod(
  id: string,
  organizationId: string,
): Promise<void> {
  await paymentMethodRepository.setDefault(id, organizationId);
}

export async function updatePaymentMethod(
  id: string,
  input: PaymentMethodFormInput,
  organizationId: string,
): Promise<void> {
  await paymentMethodRepository.update(id, input, organizationId);
}

export async function deletePaymentMethod(
  id: string,
): Promise<void> {
  await paymentMethodRepository.softDelete(id);
}

/**
 * Invoice service.
 */
export async function getInvoices(
  organizationId: string,
): Promise<OfflineInvoice[]> {
  return invoiceRepository.getAll(organizationId);
}

export async function getInvoiceById(
  id: string,
): Promise<OfflineInvoice | null> {
  return invoiceRepository.getById(id);
}

export async function createInvoice(
  input: InvoiceFormInput,
  organizationId: string,
): Promise<string> {
  return invoiceRepository.create(input, organizationId);
}

export async function markInvoiceAsPaid(
  id: string,
): Promise<void> {
  await invoiceRepository.markAsPaid(id);
}

export async function markInvoiceSynced(
  id: string,
  version: number,
): Promise<void> {
  await invoiceRepository.markSynced(id, version);
}

/**
 * Invoice line item service.
 */
export async function getInvoiceLineItems(
  invoiceId: string,
): Promise<OfflineInvoiceLineItem[]> {
  return invoiceLineItemRepository.getAll(invoiceId);
}

export async function createInvoiceLineItem(
  input: InvoiceLineItemFormInput,
): Promise<string> {
  return invoiceLineItemRepository.create(input);
}

export async function markInvoiceLineItemSynced(
  id: string,
  version: number,
): Promise<void> {
  await invoiceLineItemRepository.markSynced(id, version);
}

/**
 * Subscription plan change (upgrade/downgrade).
 */
export type PlanChangeTiming = 'IMMEDIATE' | 'NEXT_PERIOD';
export type ProrationMode = 'PRORATE' | 'FULL' | 'NONE';

export type ChangePlanInput = {
  subscriptionId: string;
  toPlan: string;
  timing?: PlanChangeTiming;
  proration?: ProrationMode;
  effectiveDate?: string;
};

export type ChangePlanResult = {
  change: Record<string, unknown>;
  prorationPreview: {
    currency: string;
    fromPlan: string;
    toPlan: string;
    fromAmountMinor: number;
    toAmountMinor: number;
    prorationAmountMinor: number;
    creditMinor: number;
    chargeMinor: number;
    timing: PlanChangeTiming;
    proration: ProrationMode;
    effectiveDate: string;
  };
};

export type ProrationPreview = {
  currency: string;
  fromPlan: string;
  toPlan: string;
  fromAmountMinor: number;
  toAmountMinor: number;
  prorationAmountMinor: number;
  creditMinor: number;
  chargeMinor: number;
  timing: PlanChangeTiming;
  proration: ProrationMode;
  effectiveDate: string;
};

export async function previewPlanChange(
  subscriptionId: string,
  toPlan: string,
  proration: ProrationMode = 'PRORATE',
): Promise<ProrationPreview> {
  const res = await apiClient.get<ProrationPreview>(
    `/subscriptions/change-plan/preview?subscriptionId=${encodeURIComponent(subscriptionId)}&toPlan=${encodeURIComponent(toPlan)}&proration=${proration}`,
  );
  return res;
}

export async function changeSubscriptionPlan(
  input: ChangePlanInput,
): Promise<ChangePlanResult> {
  const res = await apiClient.post<ChangePlanResult>('/subscriptions/change-plan', {
    subscriptionId: input.subscriptionId,
    toPlan: input.toPlan,
    timing: input.timing ?? 'IMMEDIATE',
    proration: input.proration ?? 'PRORATE',
    effectiveDate: input.effectiveDate ?? undefined,
  });
  return res;
}

export async function reactivateSubscription(
  subscriptionId: string,
): Promise<{ subscriptionId: string; status: string }> {
  const res = await apiClient.post<{ subscriptionId: string; status: string }>(
    '/subscriptions/reactivate',
    { subscriptionId },
  );
  return res;
}

export async function renewSubscription(
  subscriptionId: string,
): Promise<{ subscriptionId: string; status: string }> {
  const res = await apiClient.post<{ subscriptionId: string; status: string }>(
    '/subscriptions/renew',
    { subscriptionId },
  );
  return res;
}

/**
 * Dashboard / overview types.
 */
export type BillingDashboard = {
  subscription: OfflineSubscription | null;
  upcomingInvoices: OfflineInvoice[];
  entitlements: Record<string, unknown> | null;
  accessMode: string | null;
  quota: Record<string, unknown> | null;
};

export async function getMySubscription(
  organizationId?: string,
): Promise<OfflineSubscription | null> {
  const url = organizationId
    ? `/subscriptions/me?organizationId=${encodeURIComponent(organizationId)}`
    : '/subscriptions/me';
  const res = await apiClient.get<OfflineSubscription | null>(url);
  return res;
}

export async function getEntitlements(
  organizationId?: string,
): Promise<Record<string, unknown> | null> {
  const url = organizationId
    ? `/subscriptions/entitlements?organizationId=${encodeURIComponent(organizationId)}`
    : '/subscriptions/entitlements';
  const res = await apiClient.get<Record<string, unknown>>(url);
  return res;
}

export async function getAccessMode(
  organizationId?: string,
): Promise<string | null> {
  const url = organizationId
    ? `/subscriptions/access-mode?organizationId=${encodeURIComponent(organizationId)}`
    : '/subscriptions/access-mode';
  const res = await apiClient.get<{ accessMode: string }>(url);
  return res?.accessMode ?? null;
}

export async function checkQuota(
  metric: string,
  quantity?: number,
  organizationId?: string,
): Promise<Record<string, unknown> | null> {
  const params = new URLSearchParams({ metric });
  if (quantity !== undefined) params.set('quantity', String(quantity));
  if (organizationId) params.set('organizationId', organizationId);
  const res = await apiClient.get<Record<string, unknown>>(
    `/subscriptions/quota?${params.toString()}`,
  );
  return res;
}

export async function loadBillingDashboard(
  organizationId?: string,
): Promise<BillingDashboard> {
  const [subscription, entitlements, accessMode] = await Promise.all([
    getMySubscription(organizationId),
    getEntitlements(organizationId),
    getAccessMode(organizationId),
  ]);
  let upcomingInvoices: OfflineInvoice[] = [];
  try {
    upcomingInvoices = await getInvoices('current');
  } catch {
    upcomingInvoices = [];
  }
  return {
    subscription,
    upcomingInvoices,
    entitlements,
    accessMode,
    quota: null,
  };
}

/**
 * Add-on types.
 */
export type AddOn = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  amountMinor: number;
  currency: string;
  maxQuantity: number | null;
  isActive: boolean;
};

export type AddOnListItem = {
  id: string;
  subscriptionId: string;
  addOnId: string;
  addOnKey: string | null;
  addOnName: string | null;
  quantity: number;
  amountMinor: number;
  currency: string;
  status: string;
  createdAt: string | null;
};

export type PurchaseAddOnInput = {
  subscriptionId: string;
  addOnKey: string;
  quantity?: number;
};

export async function listAddOns(
  subscriptionId: string,
): Promise<AddOnListItem[]> {
  const res = await apiClient.get<AddOnListItem[]>(
    `/subscriptions/${encodeURIComponent(subscriptionId)}/add-ons`,
  );
  return res;
}

export async function purchaseAddOn(
  input: PurchaseAddOnInput,
): Promise<{ addOnId: string; status: string }> {
  const res = await apiClient.post<{ addOnId: string; status: string }>(
    `/subscriptions/${encodeURIComponent(input.subscriptionId)}/add-ons`,
    {
      addOnKey: input.addOnKey,
      quantity: input.quantity,
    },
  );
  return res;
}

export async function cancelAddOn(
  addOnId: string,
): Promise<{ addOnId: string; status: string }> {
  const res = await apiClient.post<{ addOnId: string; status: string }>(
    `/subscriptions/add-ons/${encodeURIComponent(addOnId)}/cancel`,
  );
  return res;
}

/**
 * Plan change history types.
 */
export type PlanChange = {
  id: string;
  subscriptionId: string;
  fromPlan: string;
  toPlan: string;
  timing: string;
  proration: string;
  effectiveDate: string | null;
  amountMinor: number;
  currency: string;
  status: string;
  createdBy: string | null;
  createdAt: string | null;
};

export async function listPlanChanges(
  subscriptionId: string,
): Promise<PlanChange[]> {
  const res = await apiClient.get<PlanChange[]>(
    `/subscriptions/${encodeURIComponent(subscriptionId)}/plan-changes`,
  );
  return res;
}
