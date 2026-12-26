import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import {
  PaymentProviderInterface,
  ProviderCapabilitiesDeclaration,
  ProviderCapabilities,
  CheckoutSessionRequest,
  CheckoutSessionResult,
  SubscriptionResult,
  CancelResult,
  RefundResult,
  WebhookEventResult,
  PaymentStatusResult,
} from '../payment-provider.interface.js';

@Injectable()
export class XenditProvider extends PaymentProviderInterface {
  private readonly secretKey: string;
  private readonly baseUrl: string;

  constructor() {
    super();
    this.secretKey = process.env.XENDIT_SECRET_KEY ?? '';
    this.baseUrl = process.env.XENDIT_IS_PRODUCTION === 'true'
      ? 'https://api.xendit.co'
      : 'https://api-sandbox.xendit.co';
  }

  getProviderName(): string {
    return 'xendit';
  }

  getCapabilities(): ProviderCapabilitiesDeclaration {
    return {
      provider: 'xendit',
      capabilities: [
        ProviderCapabilities.ONE_TIME_PAYMENT,
        ProviderCapabilities.RECURRING_PAYMENT,
        ProviderCapabilities.AUTOMATIC_RENEWAL,
        ProviderCapabilities.REFUND,
      ],
      supportedCurrencies: ['IDR', 'USD'],
      supportedCountries: ['ID', 'PH', 'VN'],
      requiresMerchantActivation: true,
      recurringSupported: true,
    };
  }

  async createCheckoutSession(
    request: CheckoutSessionRequest,
  ): Promise<CheckoutSessionResult> {
    if (!this.secretKey) {
      throw new BadRequestException(
        'Xendit secret key not configured.',
      );
    }

    const invoiceId = `inv_${Date.now()}_${request.userId}`;

    const response = await fetch(`${this.baseUrl}/v2/invoices`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(this.secretKey + ':').toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        external_id: invoiceId,
        amount: request.amount,
        currency: request.currency,
        payer_email: request.customerEmail,
        description: `AgriMap AI - ${request.plan} plan`,
        success_redirect_url: request.successUrl,
        failure_redirect_url: request.cancelUrl,
        metadata: {
          userId: request.userId,
          plan: request.plan,
          ...(request.organizationId
            ? { organizationId: request.organizationId }
            : {}),
          ...(request.metadata ?? {}),
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Xendit invoice creation failed: ${errorText}`,
      );
    }

    const invoice = await response.json();

    return {
      sessionId: invoice.id,
      sessionUrl: invoice.invoice_url,
      provider: 'xendit',
      status: invoice.status ?? 'pending',
      amount: request.amount,
      currency: request.currency,
      createdAt: invoice.created ?? new Date().toISOString(),
      metadata: {
        invoiceId,
        userId: request.userId,
        plan: request.plan,
        ...(request.organizationId
          ? { organizationId: request.organizationId }
          : {}),
      },
    };
  }

  async createRecurringSubscription(
    customerId: string,
    planId: string,
    amount: number,
    currency: string,
    interval: 'month' | 'year',
  ): Promise<SubscriptionResult> {
    if (!this.secretKey) {
      throw new BadRequestException(
        'Xendit secret key not configured.',
      );
    }

    const intervalMapping: Record<string, string> = {
      month: 'MONTH',
      year: 'YEAR',
    };

    const response = await fetch(
      `${this.baseUrl}/recurring_payment/plans`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(this.secretKey + ':').toString('base64')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          plan_id: planId,
          customer_id: customerId,
          amount: Math.round(amount),
          currency,
          interval: intervalMapping[interval] ?? 'MONTH',
          interval_count: 1,
          metadata: { planId },
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Xendit recurring plan creation failed: ${errorText}`,
      );
    }

    const plan = await response.json();

    return {
      subscriptionId: plan.id,
      providerSubscriptionId: plan.id,
      status: plan.status ?? 'active',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(
        Date.now() +
          (interval === 'year' ? 365 : 30) * 24 * 60 * 60 * 1000,
      ),
      cancelAtPeriodEnd: false,
    };
  }

  async cancelSubscription(
    subscriptionId: string,
    atPeriodEnd?: boolean,
  ): Promise<CancelResult> {
    if (!this.secretKey) {
      throw new BadRequestException(
        'Xendit secret key not configured.',
      );
    }

    const response = await fetch(
      `${this.baseUrl}/recurring_payment/plans/${subscriptionId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Basic ${Buffer.from(this.secretKey + ':').toString('base64')}`,
          'Content-Type': 'application/json',
        },
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Xendit subscription cancellation failed: ${errorText}`,
      );
    }

    const result = await response.json();

    return {
      subscriptionId: result.id ?? subscriptionId,
      status: result.status ?? 'inactive',
      cancelledAt: new Date(),
    };
  }

  async refundPayment(
    paymentId: string,
    amount?: number,
  ): Promise<RefundResult> {
    if (!this.secretKey) {
      throw new BadRequestException(
        'Xendit secret key not configured.',
      );
    }

    const refundRequest: Record<string, unknown> = {
      external_refund_id: `refund_${Date.now()}`,
      ...(amount !== undefined ? { amount: Math.round(amount) } : {}),
    };

    const response = await fetch(
      `${this.baseUrl}/v2/invoices/${paymentId}/refunds`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(this.secretKey + ':').toString('base64')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(refundRequest),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Xendit refund failed: ${errorText}`,
      );
    }

    const result = await response.json();

    return {
      paymentId,
      refundId: result.id ?? `refund_${Date.now()}`,
      status: result.status ?? 'succeeded',
      amount: amount ?? result.amount ?? 0,
      currency: 'IDR',
    };
  }

  async updateSubscription(
    subscriptionId: string,
    planId: string,
  ): Promise<SubscriptionResult> {
    throw new BadRequestException(
      'Xendit subscription update not supported.',
    );
  }

  async getPaymentStatus(
    paymentId: string,
  ): Promise<PaymentStatusResult> {
    if (!this.secretKey) {
      throw new BadRequestException(
        'Xendit secret key not configured.',
      );
    }

    const response = await fetch(
      `${this.baseUrl}/v2/invoices/${paymentId}`,
      {
        headers: {
          Authorization: `Basic ${Buffer.from(this.secretKey + ':').toString('base64')}`,
          Accept: 'application/json',
        },
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Xendit payment status lookup failed: ${errorText}`,
      );
    }

    const result = await response.json();

    return {
      paymentId,
      status: result.status ?? 'unknown',
      amount: result.amount ?? 0,
      currency: result.currency ?? 'IDR',
      paidAt: result.paid_at ? new Date(result.paid_at) : undefined,
    };
  }

  async createCustomerPortal(
    customerId: string,
    returnUrl?: string,
  ): Promise<{ portalUrl: string }> {
    throw new BadRequestException(
      'Xendit customer portal not supported.',
    );
  }

  async verifyWebhookSignature(
    payload: string | Buffer,
    signature: string | undefined,
    secret: string,
  ): Promise<boolean> {
    if (!signature || !secret) {
      return false;
    }

    try {
      const expected = Buffer.from(secret, 'utf8');
      const received = Buffer.from(signature, 'utf8');
      if (received.length !== expected.length) {
        return false;
      }
      return timingSafeEqual(received, expected);
    } catch {
      return false;
    }
  }

  async parseWebhookEvent(
    payload: string | Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): Promise<WebhookEventResult> {
    const body =
      typeof payload === 'string' ? JSON.parse(payload) : JSON.parse(payload.toString('utf8'));

    const eventTypeMap: Record<string, string> = {
      'recurring.plan.activated': 'recurring.plan.activated',
      'recurring.plan.inactivated': 'recurring.plan.inactivated',
      'recurring.cycle.created': 'recurring.cycle.created',
      'recurring.cycle.retrying': 'recurring.cycle.retrying',
      'recurring.cycle.succeeded': 'recurring.cycle.succeeded',
      'recurring.cycle.failed': 'recurring.cycle.failed',
      'invoice.paid': 'invoice.paid',
      'invoice.expired': 'invoice.expired',
    };

    return {
      eventId: body.id ?? Date.now().toString(),
      eventType: eventTypeMap[body.event ?? body.status ?? 'unknown'],
      processed: false,
      subscriptionId: body.recurring_payment_id ?? body.subscription_id,
      paymentId: body.external_id ?? body.invoice_id,
    };
  }

  async createCustomer(
    email: string,
    metadata?: Record<string, string>,
  ): Promise<{ customerId: string }> {
    const customerId = `cust_${Date.now()}_${email.replace(/[^a-zA-Z0-9]/g, '_')}`;
    return { customerId };
  }
}
