import { BadRequestException, Injectable } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  BillingPlans,
  calculatePlanQuote,
  PLAN_DEFINITIONS,
  type BillingPlan,
} from '../billing/billing.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PricingService } from '../pricing/pricing.service.js';
import {
  PaymentProviders,
  type CheckoutRequest,
  type PaymentCheckoutSession,
  type PortalSession,
  type PaymentProvider,
} from './payment.types.js';

@Injectable()
export class PaymentGatewayService {
  private readonly provider: PaymentProvider =
    (process.env.PAYMENT_PROVIDER as PaymentProvider) ??
    (process.env.STRIPE_SECRET_KEY ? PaymentProviders.STRIPE : PaymentProviders.MOCK);

  private readonly stripeSecretKey = process.env.STRIPE_SECRET_KEY ?? '';

  private readonly webhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? '';

  private readonly successUrl =
    process.env.PAYMENT_SUCCESS_URL ?? 'http://127.0.0.1:3000/billing/success';

  private readonly cancelUrl =
    process.env.PAYMENT_CANCEL_URL ?? 'http://127.0.0.1:3000/billing/cancel';

  private readonly portalUrl =
    process.env.PAYMENT_PORTAL_URL ?? 'http://127.0.0.1:3000/billing/portal';

  /**
   * Dependencies are optional so the service can still be constructed in
   * isolation (tests). When PricingService is available, checkout amounts are
   * resolved from the DB-backed pricing catalog; otherwise the legacy plan
   * quote is used as a fallback.
   */
  constructor(
    private readonly prisma?: PrismaService,
    private readonly pricing?: PricingService,
  ) {}

  /**
   * Resolves the base plan charge amount in minor units from the DB-backed
   * pricing catalog. No hardcoded fallback is used: if no published price
   * exists, the checkout is rejected.
   */
  private async resolveBaseAmountMinor(
    plan: string,
    currency: string,
    interval: 'MONTHLY' | 'YEARLY',
  ): Promise<number> {
    if (!this.pricing) {
      throw new BadRequestException('Pricing service is not available.');
    }
    const effective = await this.pricing.getEffectivePriceByKey(
      plan,
      currency,
      interval,
    );
    if (!effective) {
      throw new BadRequestException(
        `No published price for plan ${plan} in ${currency}/${interval}.`,
      );
    }
    return Number(effective.amount);
  }

  async createCheckoutSession(
    dto: CheckoutRequest,
  ): Promise<PaymentCheckoutSession> {
    const normalizedPlan = dto.plan.toUpperCase();
    const definition = PLAN_DEFINITIONS[normalizedPlan as BillingPlan];

    if (!definition) {
      throw new BadRequestException(`Unsupported plan: ${dto.plan}`);
    }

    if (
      normalizedPlan === BillingPlans.ENTERPRISE &&
      (!dto.organizationId || dto.areaHectares === undefined)
    ) {
      throw new BadRequestException(
        'Corporate checkout requires organizationId and areaHectares.',
      );
    }

    if (
      normalizedPlan === BillingPlans.ENTERPRISE &&
      this.provider === PaymentProviders.STRIPE
    ) {
      throw new BadRequestException(
        'Live corporate checkout remains disabled until subscription webhooks and organization billing reconciliation are verified.',
      );
    }

    const quote = calculatePlanQuote(
      normalizedPlan as BillingPlan,
      dto.areaHectares,
    );

    // Base plan price from the DB-backed catalog; area surcharge comes from the
    // plan definition metadata (not a price fallback).
    const baseAmountMinor = await this.resolveBaseAmountMinor(
      normalizedPlan,
      quote.currency,
      'MONTHLY',
    );
    const surchargeMinor = Math.max(0, quote.amount - quote.baseAmount);
    const amountMinor = baseAmountMinor + surchargeMinor;

    if (this.provider === PaymentProviders.STRIPE && this.stripeSecretKey) {
      const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.stripeSecretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          mode: 'subscription',
          success_url: `${this.successUrl}?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: this.cancelUrl,
          'line_items[0][price_data][recurring][interval]': 'month',
          'line_items[0][quantity]': '1',
          'line_items[0][price_data][currency]': quote.currency.toLowerCase(),
          'line_items[0][price_data][unit_amount]': String(amountMinor),
          'line_items[0][price_data][product_data][name]': `${definition.name} plan`,
          'metadata[userId]': dto.userId,
          'metadata[plan]': normalizedPlan,
          'metadata[billingUnit]': definition.billingUnit,
          ...(dto.organizationId
            ? {
                'metadata[organizationId]': dto.organizationId,
                'metadata[areaHectares]': String(dto.areaHectares),
              }
            : {}),
          'subscription_data[metadata][userId]': dto.userId,
          'subscription_data[metadata][plan]': normalizedPlan,
          ...(dto.organizationId
            ? {
                'subscription_data[metadata][organizationId]': dto.organizationId,
                'subscription_data[metadata][areaHectares]': String(dto.areaHectares),
              }
            : {}),
          ...(dto.customerEmail ? { customer_email: dto.customerEmail } : {}),
        }).toString(),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new BadRequestException(
          `Payment provider rejected the checkout request: ${errorText}`,
        );
      }

      const stripeSession = (await response.json()) as any;
      return {
        id: stripeSession.id,
        provider: PaymentProviders.STRIPE,
        plan: normalizedPlan,
        status: (stripeSession.status ?? 'open') as PaymentCheckoutSession['status'],
        amount: amountMinor,
        currency: quote.currency,
        url: stripeSession.url ?? this.successUrl,
        createdAt: new Date().toISOString(),
        metadata: {
          userId: dto.userId,
          plan: normalizedPlan,
          ...(dto.organizationId ? { organizationId: dto.organizationId } : {}),
          ...(dto.areaHectares !== undefined
            ? { areaHectares: dto.areaHectares }
            : {}),
        },
      };
    }

    return {
      id: `mock_checkout_${Date.now()}`,
      provider: PaymentProviders.MOCK,
      plan: normalizedPlan,
      status: 'open',
      amount: amountMinor,
      currency: quote.currency,
      url: `${this.portalUrl}?demo=1&plan=${normalizedPlan}&userId=${encodeURIComponent(dto.userId)}`,
      createdAt: new Date().toISOString(),
      metadata: {
        userId: dto.userId,
        plan: normalizedPlan,
        billingUnit: definition.billingUnit,
        ...(dto.organizationId ? { organizationId: dto.organizationId } : {}),
        ...(dto.areaHectares !== undefined
          ? { areaHectares: dto.areaHectares }
          : {}),
      },
    };
  }

  async createCustomerPortal(dto: {
    userId: string;
    returnUrl?: string;
  }): Promise<PortalSession> {
    if (this.provider === PaymentProviders.STRIPE && this.stripeSecretKey) {
      const response = await fetch(
        'https://api.stripe.com/v1/billing_portal/sessions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.stripeSecretKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            customer: dto.userId,
            return_url: dto.returnUrl ?? this.successUrl,
          }).toString(),
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new BadRequestException(
          `Stripe portal creation failed: ${errorText}`,
        );
      }

      const stripePortal = (await response.json()) as any;
      return {
        id: stripePortal.id,
        provider: PaymentProviders.STRIPE,
        userId: dto.userId,
        url: stripePortal.url ?? `${this.portalUrl}?customer=${dto.userId}`,
        createdAt: new Date().toISOString(),
      };
    }

    return {
      id: `portal_${Date.now()}`,
      provider: PaymentProviders.MOCK,
      userId: dto.userId,
      url: `${this.portalUrl}?customer=${dto.userId}&demo=1`,
      createdAt: new Date().toISOString(),
    };
  }

  verifyWebhookSignature(payload: string, signature: string | undefined): boolean {
    const signingSecret = this.webhookSecret;

    if (!signature || !signingSecret) {
      return false;
    }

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

    const expected = Buffer.from(
      createHmac('sha256', signingSecret)
        .update(`${timestamp}.${payload}`)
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
  }
}
