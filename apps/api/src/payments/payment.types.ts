export const PaymentProviders = {
  STRIPE: 'stripe',
  MIDTRANS: 'midtrans',
  XENDIT: 'xendit',
  CRYPTO: 'crypto',
  MOCK: 'mock',
} as const;

export type PaymentProvider =
  (typeof PaymentProviders)[keyof typeof PaymentProviders];

export type PaymentStatus = 'open' | 'complete' | 'cancelled' | 'pending';

export type CheckoutRequest = {
  userId: string;
  plan: string;
  customerEmail?: string;
  organizationId?: string;
  areaHectares?: number;
  provider?: PaymentProvider;
};

export type PaymentCheckoutSession = {
  id: string;
  provider: PaymentProvider;
  plan: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  url: string;
  createdAt: string;
  metadata?: Record<string, unknown>;
};

export type PortalSession = {
  id: string;
  provider: PaymentProvider;
  userId: string;
  url: string;
  createdAt: string;
};

export type PaymentInvoice = {
  id: string;
  userId: string;
  plan: string;
  sessionId: string;
  amount: number;
  currency: string;
  status: 'paid' | 'pending' | 'failed';
  provider: PaymentProvider;
  createdAt: string;
};

export type PaymentTransaction = {
  id: string;
  userId: string;
  type: 'checkout' | 'webhook' | 'portal';
  plan: string;
  provider: PaymentProvider;
  status: string;
  createdAt: string;
  metadata?: Record<string, unknown>;
};

export type WebhookEvent = {
  id: string;
  type: string;
  provider: PaymentProvider;
  createdAt: string;
  data: Record<string, unknown>;
};
