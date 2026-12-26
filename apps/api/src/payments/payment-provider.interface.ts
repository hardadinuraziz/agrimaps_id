export const ProviderCapabilities = {
  ONE_TIME_PAYMENT: 'one_time_payment',
  RECURRING_PAYMENT: 'recurring_payment',
  AUTOMATIC_RENEWAL: 'automatic_renewal',
  PAYMENT_METHOD_UPDATE: 'payment_method_update',
  CANCELLATION: 'cancellation',
  REFUND: 'refund',
} as const;

export type ProviderCapability =
  (typeof ProviderCapabilities)[keyof typeof ProviderCapabilities];

export type ProviderCapabilitiesDeclaration = {
  provider: string;
  capabilities: ProviderCapability[];
  supportedCurrencies: string[];
  supportedCountries: string[];
  requiresMerchantActivation: boolean;
  recurringSupported: boolean;
};

export type CheckoutSessionRequest = {
  userId: string;
  plan: string;
  amount: number;
  currency: string;
  customerEmail?: string;
  organizationId?: string;
  successUrl?: string;
  cancelUrl?: string;
  metadata?: Record<string, string>;
};

export type CheckoutSessionResult = {
  sessionId: string;
  sessionUrl: string;
  provider: string;
  status: string;
  amount: number;
  currency: string;
  createdAt: string;
  metadata?: Record<string, string>;
};

export type SubscriptionResult = {
  subscriptionId: string;
  providerSubscriptionId: string;
  status: string;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
};

export type CancelResult = {
  subscriptionId: string;
  status: string;
  cancelledAt: Date;
};

export type RefundResult = {
  paymentId: string;
  refundId: string;
  status: string;
  amount: number;
  currency: string;
};

export type WebhookEventResult = {
  eventId: string;
  eventType: string;
  processed: boolean;
  subscriptionId?: string;
  paymentId?: string;
};

export type PaymentStatusResult = {
  paymentId: string;
  status: string;
  amount: number;
  currency: string;
  paidAt?: Date;
};

export abstract class PaymentProviderInterface {
  abstract getProviderName(): string;

  abstract getCapabilities(): ProviderCapabilitiesDeclaration;

  abstract createCheckoutSession(
    request: CheckoutSessionRequest,
  ): Promise<CheckoutSessionResult>;

  abstract createRecurringSubscription?(
    customerId: string,
    planId: string,
    amount: number,
    currency: string,
    interval: 'month' | 'year',
  ): Promise<SubscriptionResult>;

  abstract cancelSubscription?(
    subscriptionId: string,
    atPeriodEnd?: boolean,
  ): Promise<CancelResult>;

  abstract updateSubscription?(
    subscriptionId: string,
    planId: string,
  ): Promise<SubscriptionResult>;

  abstract getPaymentStatus(
    paymentId: string,
  ): Promise<PaymentStatusResult>;

  abstract verifyWebhookSignature(
    payload: string | Buffer,
    signature: string | undefined,
    secret: string,
  ): Promise<boolean>;

  validateNotification?(
    payload: unknown,
  ): {
    valid: boolean;
    reason?: string;
    orderId?: string;
    statusCode?: number;
    transactionStatus?: string;
    fraudStatus?: string;
    grossAmount?: number;
    currency?: string;
  };

  abstract parseWebhookEvent(
    payload: string | Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): Promise<WebhookEventResult>;

  abstract refundPayment?(
    paymentId: string,
    amount?: number,
  ): Promise<RefundResult>;

  abstract createCustomer?(
    email: string,
    metadata?: Record<string, string>,
  ): Promise<{ customerId: string }>;

  abstract createCustomerPortal?(
    customerId: string,
    returnUrl?: string,
  ): Promise<{ portalUrl: string }>;
}
