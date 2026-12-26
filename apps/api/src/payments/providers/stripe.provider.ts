import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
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
export class StripeProvider extends PaymentProviderInterface {
  private readonly secretKey: string;
  private readonly baseUrl = 'https://api.stripe.com/v1';

  constructor() {
    super();
    this.secretKey = process.env.STRIPE_SECRET_KEY ?? '';
  }

  getProviderName(): string {
    return 'stripe';
  }

  getCapabilities(): ProviderCapabilitiesDeclaration {
    return {
      provider: 'stripe',
      capabilities: [
        ProviderCapabilities.ONE_TIME_PAYMENT,
        ProviderCapabilities.RECURRING_PAYMENT,
        ProviderCapabilities.AUTOMATIC_RENEWAL,
        ProviderCapabilities.PAYMENT_METHOD_UPDATE,
        ProviderCapabilities.CANCELLATION,
        ProviderCapabilities.REFUND,
      ],
      supportedCurrencies: ['IDR', 'USD', 'EUR', 'SGD', 'JPY'],
      supportedCountries: [
        'US', 'CA', 'GB', 'AU', 'DE', 'FR', 'NL', 'IE', 'BE', 'ES', 'IT',
        'AT', 'DK', 'FI', 'NO', 'SE', 'CH', 'PT', 'GR', 'LU', 'EE', 'LV',
        'LT', 'SK', 'SI', 'HR', 'BG', 'RO', 'HU', 'PL', 'CZ', 'MT', 'CY',
        'IS', 'LI', 'ME', 'AE', 'BR', 'MX', 'AR', 'CL', 'CO', 'PE', 'SG',
        'HK', 'JP', 'IN', 'ID', 'PH', 'VN', 'TH', 'MY', 'TW', 'KR',
      ],
      requiresMerchantActivation: true,
      recurringSupported: true,
    };
  }

  async createCheckoutSession(
    request: CheckoutSessionRequest,
  ): Promise<CheckoutSessionResult> {
    if (!this.secretKey) {
      throw new BadRequestException(
        'Stripe secret key not configured.',
      );
    }

    const response = await fetch(
      `${this.baseUrl}/checkout/sessions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          mode: 'subscription',
          success_url: request.successUrl ?? 'http://127.0.0.1:3000/billing/success',
          cancel_url: request.cancelUrl ?? 'http://127.0.0.1:3000/billing/cancel',
          'line_items[0][price_data][recurring][interval]': 'month',
          'line_items[0][quantity]': '1',
          'line_items[0][price_data][currency]': request.currency.toLowerCase(),
          'line_items[0][price_data][unit_amount]': String(Math.round(request.amount)),
          'line_items[0][price_data][product_data][name]': `AgriMap AI - ${request.plan} plan`,
          'metadata[userId]': request.userId,
          'metadata[plan]': request.plan,
          ...(request.organizationId
            ? {
                'metadata[organizationId]': request.organizationId,
              }
            : {}),
          ...(request.metadata ?? {}),
          'subscription_data[metadata][userId]': request.userId,
          'subscription_data[metadata][plan]': request.plan,
          ...(request.organizationId
            ? {
                'subscription_data[metadata][organizationId]': request.organizationId,
              }
            : {}),
          ...(request.customerEmail ? { customer_email: request.customerEmail } : {}),
        }).toString(),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Stripe checkout session failed: ${errorText}`,
      );
    }

    const session = await response.json();

    return {
      sessionId: session.id,
      sessionUrl: session.url,
      provider: 'stripe',
      status: session.status ?? 'open',
      amount: request.amount,
      currency: request.currency,
      createdAt: new Date(session.created * 1000).toISOString(),
      metadata: {
        userId: request.userId,
        plan: request.plan,
        ...(request.organizationId
          ? { organizationId: request.organizationId }
          : {}),
        ...(request.metadata ?? {}),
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
        'Stripe secret key not configured.',
      );
    }

    const response = await fetch(
      `${this.baseUrl}/subscriptions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          customer: customerId,
          'items[0][price_data][currency]': currency.toLowerCase(),
          'items[0][price_data][unit_amount]': String(Math.round(amount)),
          'items[0][price_data][recurring][interval]': interval,
          'items[0][price_data][product_data][name]': `AgriMap AI - ${planId} plan`,
          'expand[]': 'latest_invoice',
          'metadata[planId]': planId,
        }).toString(),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Stripe subscription creation failed: ${errorText}`,
      );
    }

    const subscription = await response.json();

    return {
      subscriptionId: subscription.id,
      providerSubscriptionId: subscription.id,
      status: subscription.status,
      currentPeriodStart: new Date(
        subscription.current_period_start * 1000,
      ),
      currentPeriodEnd: new Date(
        subscription.current_period_end * 1000,
      ),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
    };
  }

  async cancelSubscription(
    subscriptionId: string,
    atPeriodEnd?: boolean,
  ): Promise<CancelResult> {
    if (!this.secretKey) {
      throw new BadRequestException(
        'Stripe secret key not configured.',
      );
    }

    const response = await fetch(
      `${this.baseUrl}/subscriptions/${subscriptionId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          ...(atPeriodEnd
            ? { 'proration_behavior': 'none' }
            : { 'invoice_now': 'true', 'proration_behavior': 'none' }),
        }).toString(),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Stripe subscription cancellation failed: ${errorText}`,
      );
    }

    const subscription = await response.json();

    return {
      subscriptionId: subscription.id,
      status: subscription.status,
      cancelledAt: new Date(),
    };
  }

  async updateSubscription(
    subscriptionId: string,
    planId: string,
  ): Promise<SubscriptionResult> {
    if (!this.secretKey) {
      throw new BadRequestException(
        'Stripe secret key not configured.',
      );
    }

    const response = await fetch(
      `${this.baseUrl}/subscriptions/${subscriptionId}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          'metadata[planId]': planId,
          'proration_behavior': 'create_prorations',
        }).toString(),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Stripe subscription update failed: ${errorText}`,
      );
    }

    const subscription = await response.json();

    return {
      subscriptionId: subscription.id,
      providerSubscriptionId: subscription.id,
      status: subscription.status,
      currentPeriodStart: new Date(
        subscription.current_period_start * 1000,
      ),
      currentPeriodEnd: new Date(
        subscription.current_period_end * 1000,
      ),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
    };
  }

  async getPaymentStatus(
    paymentId: string,
  ): Promise<PaymentStatusResult> {
    if (!this.secretKey) {
      throw new BadRequestException(
        'Stripe secret key not configured.',
      );
    }

    const response = await fetch(
      `${this.baseUrl}/payment_intents/${paymentId}`,
      {
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
        },
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Stripe payment intent lookup failed: ${errorText}`,
      );
    }

    const payment = await response.json();

    return {
      paymentId: payment.id,
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency.toUpperCase(),
      paidAt: payment.charges?.data?.[0]?.created
        ? new Date(payment.charges.data[0].created * 1000)
        : undefined,
    };
  }

  async refundPayment(
    paymentId: string,
    amount?: number,
  ): Promise<RefundResult> {
    if (!this.secretKey) {
      throw new BadRequestException(
        'Stripe secret key not configured.',
      );
    }

    const refundParams = new URLSearchParams({
      payment_intent: paymentId,
    });
    if (amount !== undefined) {
      refundParams.append('amount', String(Math.round(amount)));
    }

    const response = await fetch(
      `${this.baseUrl}/refunds`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: refundParams.toString(),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Stripe refund failed: ${errorText}`,
      );
    }

    const refund = await response.json();

    return {
      paymentId,
      refundId: refund.id,
      status: refund.status,
      amount: refund.amount,
      currency: refund.currency.toUpperCase(),
    };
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
      const parts = signature.split(',');
      const timestampPart = parts.find((part) => part.startsWith('t='));
      const signatureValues = parts
        .filter((part) => part.startsWith('v1='))
        .map((part) => part.slice(3));

      if (!timestampPart || signatureValues.length === 0) {
        return false;
      }

      const timestamp = Number(timestampPart.slice(2));
      if (
        !Number.isSafeInteger(timestamp) ||
        Math.abs(Date.now() / 1000 - timestamp) > 300
      ) {
        return false;
      }

      const payloadString =
        typeof payload === 'string' ? payload : payload.toString('utf8');
      const expected = Buffer.from(
        createHmac('sha256', secret)
          .update(`${timestamp}.${payloadString}`)
          .digest('hex'),
        'hex',
      );

      return signatureValues.some((value) => {
        const received = Buffer.from(value, 'hex');
        return (
          received.length === expected.length &&
          timingSafeEqual(received, expected)
        );
      });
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
      'checkout.session.completed': 'checkout.session.completed',
      'invoice.paid': 'invoice.paid',
      'invoice.payment_failed': 'invoice.payment_failed',
      'customer.subscription.created': 'customer.subscription.created',
      'customer.subscription.updated': 'customer.subscription.updated',
      'customer.subscription.deleted': 'customer.subscription.deleted',
    };

    return {
      eventId: body.id ?? Date.now().toString(),
      eventType: eventTypeMap[body.type ?? 'unknown'],
      processed: false,
      subscriptionId: body.data?.object?.subscription,
      paymentId: body.data?.object?.id,
    };
  }

  async createCustomer(
    email: string,
    metadata?: Record<string, string>,
  ): Promise<{ customerId: string }> {
    if (!this.secretKey) {
      throw new BadRequestException(
        'Stripe secret key not configured.',
      );
    }

    const response = await fetch(
      `${this.baseUrl}/customers`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          email,
          ...(metadata ? { 'metadata[source]': 'agrimap-ai' } : {}),
        }).toString(),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Stripe customer creation failed: ${errorText}`,
      );
    }

    const customer = await response.json();

    return { customerId: customer.id };
  }

  async createCustomerPortal(
    customerId: string,
    returnUrl?: string,
  ): Promise<{ portalUrl: string }> {
    if (!this.secretKey) {
      throw new BadRequestException(
        'Stripe secret key not configured.',
      );
    }

    const response = await fetch(
      `${this.baseUrl}/billing_portal/sessions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          customer: customerId,
          return_url: returnUrl ?? 'http://127.0.0.1:3000/billing',
        }).toString(),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Stripe portal creation failed: ${errorText}`,
      );
    }

    const portal = await response.json();

    return { portalUrl: portal.url };
  }
}
