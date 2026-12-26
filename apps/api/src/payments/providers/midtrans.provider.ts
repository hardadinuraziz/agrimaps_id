import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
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
export class MidtransProvider extends PaymentProviderInterface {
  private readonly serverKey: string;
  private readonly clientKey: string;
  private readonly isProduction: boolean;
  private readonly baseUrl: string;

  constructor() {
    super();
    this.serverKey = process.env.MIDTRANS_SERVER_KEY ?? '';
    this.clientKey = process.env.MIDTRANS_CLIENT_KEY ?? '';
    this.isProduction =
      process.env.MIDTRANS_IS_PRODUCTION === 'true';
    this.baseUrl = this.isProduction
      ? 'https://api.midtrans.com'
      : 'https://api.sandbox.midtrans.com';
  }

  getProviderName(): string {
    return 'midtrans';
  }

  getCapabilities(): ProviderCapabilitiesDeclaration {
    return {
      provider: 'midtrans',
      capabilities: [
        ProviderCapabilities.ONE_TIME_PAYMENT,
        ProviderCapabilities.RECURRING_PAYMENT,
        ProviderCapabilities.CANCELLATION,
      ],
      supportedCurrencies: ['IDR'],
      supportedCountries: ['ID'],
      requiresMerchantActivation: true,
      recurringSupported: true,
    };
  }

  async createCheckoutSession(
    request: CheckoutSessionRequest,
  ): Promise<CheckoutSessionResult> {
    if (!this.serverKey) {
      throw new BadRequestException(
        'Midtrans server key not configured.',
      );
    }

    const orderId = `order_${Date.now()}_${request.userId}`;
    const grossAmount = Math.round(request.amount);

    const snapRequest = {
      transaction_details: {
        order_id: orderId,
        gross_amount: grossAmount,
      },
      customer_details: {
        email: request.customerEmail,
      },
      metadata: {
        userId: request.userId,
        plan: request.plan,
        ...(request.organizationId
          ? { organizationId: request.organizationId }
          : {}),
        ...(request.metadata ?? {}),
      },
      expiry: {
        start_time: new Date().toISOString(),
        unit: 'minute',
        duration: 1440,
      },
    };

    const response = await fetch(`${this.baseUrl}/v2/snap`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(this.serverKey + ':').toString('base64')}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(snapRequest),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Midtrans snap request failed: ${errorText}`,
      );
    }

    const snapResponse = await response.json();

    return {
      sessionId: snapResponse.token,
      sessionUrl: snapResponse.redirect_url,
      provider: 'midtrans',
      status: 'open',
      amount: grossAmount,
      currency: request.currency,
      createdAt: new Date().toISOString(),
      metadata: {
        orderId,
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
    if (!this.serverKey) {
      throw new BadRequestException(
        'Midtrans server key not configured.',
      );
    }

    const subscriptionId = `sub_${Date.now()}`;
    const intervalMapping: Record<string, string> = {
      month: '1',
      year: '12',
    };

    const response = await fetch(
      `${this.baseUrl}/v2/subscription`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(this.serverKey + ':').toString('base64')}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          subscription_transaction_details: {
            order_id: subscriptionId,
            gross_amount: Math.round(amount),
          },
          subscription_type: intervalMapping[interval] ?? '1',
          payment_type: 'credit_card',
          customer_details: {
            customer_id: customerId,
          },
          metadata: {
            planId,
          },
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Midtrans subscription creation failed: ${errorText}`,
      );
    }

    const result = await response.json();

    return {
      subscriptionId: result.subscription_id ?? subscriptionId,
      providerSubscriptionId: result.subscription_id ?? subscriptionId,
      status: result.status ?? 'active',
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
    if (!this.serverKey) {
      throw new BadRequestException(
        'Midtrans server key not configured.',
      );
    }

    const response = await fetch(
      `${this.baseUrl}/v2/subscription/${subscriptionId}/disable`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Basic ${Buffer.from(this.serverKey + ':').toString('base64')}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Midtrans subscription cancellation failed: ${errorText}`,
      );
    }

    const result = await response.json();

    return {
      subscriptionId: result.subscription_id ?? subscriptionId,
      status: result.status ?? 'disabled',
      cancelledAt: new Date(),
    };
  }

  async refundPayment(
    paymentId: string,
    amount?: number,
  ): Promise<RefundResult> {
    if (!this.serverKey) {
      throw new BadRequestException(
        'Midtrans server key not configured.',
      );
    }

    const refundRequest: Record<string, unknown> = {
      refund_key: `refund_${Date.now()}`,
      ...(amount !== undefined ? { amount: Math.round(amount) } : {}),
    };

    const response = await fetch(
      `${this.baseUrl}/v2/${paymentId}/refund`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(this.serverKey + ':').toString('base64')}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(refundRequest),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Midtrans refund failed: ${errorText}`,
      );
    }

    const result = await response.json();

    return {
      paymentId,
      refundId: result.refund_id ?? `refund_${Date.now()}`,
      status: result.status ?? 'success',
      amount: amount ?? result.amount ?? 0,
      currency: 'IDR',
    };
  }

  async updateSubscription(
    subscriptionId: string,
    planId: string,
  ): Promise<SubscriptionResult> {
    throw new BadRequestException(
      'Midtrans subscription update not supported.',
    );
  }

  async getPaymentStatus(
    paymentId: string,
  ): Promise<PaymentStatusResult> {
    if (!this.serverKey) {
      throw new BadRequestException(
        'Midtrans server key not configured.',
      );
    }

    const response = await fetch(
      `${this.baseUrl}/v2/${paymentId}/status`,
      {
        headers: {
          Authorization: `Basic ${Buffer.from(this.serverKey + ':').toString('base64')}`,
          Accept: 'application/json',
        },
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new BadRequestException(
        `Midtrans payment status lookup failed: ${errorText}`,
      );
    }

    const result = await response.json();

    return {
      paymentId,
      status: result.transaction_status ?? 'unknown',
      amount: result.gross_amount ?? 0,
      currency: 'IDR',
      paidAt: result.transaction_time
        ? new Date(result.transaction_time)
        : undefined,
    };
  }

  async createCustomerPortal(
    customerId: string,
    returnUrl?: string,
  ): Promise<{ portalUrl: string }> {
    throw new BadRequestException(
      'Midtrans customer portal not supported.',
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
      const body = typeof payload === 'string' ? JSON.parse(payload) : JSON.parse(payload.toString('utf8'));

      const orderId = body.order_id;
      const statusCode = body.status_code;
      const grossAmount = body.gross_amount;

      if (typeof orderId !== 'string' || orderId.length === 0) {
        return false;
      }
      if (typeof statusCode !== 'number' && typeof statusCode !== 'string') {
        return false;
      }
      if (typeof grossAmount !== 'number' && typeof grossAmount !== 'string') {
        return false;
      }

      if (typeof signature !== 'string' || !/^[0-9a-fA-F]{128}$/.test(signature)) {
        return false;
      }

      const statusCodeStr = String(statusCode);
      const grossAmountStr = String(grossAmount);

      const input = `${orderId}${statusCodeStr}${grossAmountStr}${secret}`;
      const expected = createHash('sha512').update(input).digest('hex');

      const received = Buffer.from(signature, 'hex');
      const expectedBuf = Buffer.from(expected, 'hex');

      if (received.length !== expectedBuf.length) {
        return false;
      }

      return timingSafeEqual(received, expectedBuf);
    } catch {
      return false;
    }
  }

  validateNotification(payload: unknown): {
    valid: boolean;
    reason?: string;
    orderId?: string;
    statusCode?: number;
    transactionStatus?: string;
    fraudStatus?: string;
    grossAmount?: number;
    currency?: string;
  } {
    if (typeof payload !== 'object' || payload === null) {
      return { valid: false, reason: 'Payload is not an object.' };
    }

    const body = payload as Record<string, unknown>;

    const statusCode = body.status_code;
    if (statusCode !== 200 && statusCode !== '200') {
      return { valid: false, reason: `Unexpected status_code: ${String(statusCode)}.` };
    }

    const transactionStatus = typeof body.transaction_status === 'string' ? body.transaction_status : undefined;
    if (!transactionStatus) {
      return { valid: false, reason: 'Missing transaction_status.' };
    }

    const eligibleStatuses = ['settlement', 'capture'];
    if (!eligibleStatuses.includes(transactionStatus)) {
      return { valid: false, reason: `Transaction status not eligible: ${transactionStatus}.` };
    }

    const fraudStatus = typeof body.fraud_status === 'string' ? body.fraud_status : undefined;
    if (fraudStatus !== undefined && fraudStatus !== 'accept') {
      return { valid: false, reason: `Fraud status not accepted: ${fraudStatus}.` };
    }

    const orderId = typeof body.order_id === 'string' ? body.order_id : undefined;
    if (!orderId) {
      return { valid: false, reason: 'Missing order_id.' };
    }

    const grossAmount = typeof body.gross_amount === 'number' ? body.gross_amount : undefined;
    if (grossAmount === undefined || grossAmount <= 0) {
      return { valid: false, reason: 'Invalid or missing gross_amount.' };
    }

    const currency = typeof body.currency === 'string' ? body.currency : undefined;

    return {
      valid: true,
      orderId,
      statusCode: Number(statusCode),
      transactionStatus,
      fraudStatus,
      grossAmount,
      currency,
    };
  }

  async parseWebhookEvent(
    payload: string | Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): Promise<WebhookEventResult> {
    const body =
      typeof payload === 'string' ? JSON.parse(payload) : JSON.parse(payload.toString('utf8'));

    return {
      eventId: body.transaction_time ?? body.order_id ?? Date.now().toString(),
      eventType: body.transaction_status ?? 'unknown',
      processed: false,
      subscriptionId: body.metadata?.subscription_id,
      paymentId: body.order_id,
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
