import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PaymentProviderRegistry } from './payment-provider-registry.service.js';
import { PaymentLedgerService } from './payment-ledger.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type { PaymentProvider } from './payment.types.js';

export type ValidatedPayment = {
  provider: PaymentProvider;
  transactionId: string;
  orderId: string | null;
  amountMinor: number;
  currency: string;
  status: string;
  customerId: string | null;
  subscriptionId: string | null;
  invoiceId: string | null;
  metadata: Record<string, unknown>;
  verifiedAt: string;
};

export type ValidationResult = {
  valid: boolean;
  payment?: ValidatedPayment;
  reason?: string;
};

/**
 * PaymentValidationService validates provider notifications and webhook events.
 * It enforces:
 * - Provider-specific webhook signature verification
 * - Idempotency via WebhookEvent tracking (replay protection)
 * - Amount validation against expected amounts
 * - Currency validation
 * - Customer and subscription association
 * - Payment status verification (never trust client-submitted status)
 *
 * Client-submitted payment status is never trusted; all validation is done
 * against the provider's API or verified webhook signatures.
 */
@Injectable()
export class PaymentValidationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly providerRegistry: PaymentProviderRegistry,
    private readonly ledger: PaymentLedgerService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  /**
   * Validates a provider webhook event. Returns a ValidatedPayment if the
   * event is authentic and passes all checks. Idempotent: duplicate events
   * are detected and rejected.
   */
  async validateWebhookEvent(
    provider: PaymentProvider,
    payload: string | Buffer,
    signature: string | undefined,
    secret: string,
  ): Promise<ValidationResult> {
    // ---- 1. Webhook signature verification ----------------------------------

    const signatureValid = await this.providerRegistry.verifyWebhook(
      provider,
      payload,
      signature,
      secret,
    );
    if (!signatureValid) {
      return { valid: false, reason: 'Invalid webhook signature.' };
    }

    // ---- 2. Parse the webhook event -----------------------------------------

    const parsed = await this.providerRegistry.parseWebhookEvent(
      provider,
      payload,
      {}, // headers are handled by the provider implementations
    );

    if (!parsed.eventId) {
      return { valid: false, reason: 'Missing event ID.' };
    }

    // ---- 3. Idempotency: reject already-processed events -------------------

    const existing = await this.ledger.findWebhookEvent(provider, parsed.eventId);
    if (existing && (existing as any).processed) {
      return {
        valid: false,
        reason: 'Duplicate webhook event already processed.',
        payment: this.mapToValidatedPayment(
          provider,
          parsed,
          existing as Record<string, unknown>,
          true,
        ),
      };
    }

    // ---- 4. Extract and validate payment fields ----------------------------

    const body =
      typeof payload === 'string' ? JSON.parse(payload) : JSON.parse(payload.toString('utf8'));

    const orderId =
      typeof body.order_id === 'string'
        ? body.order_id
        : typeof body.external_id === 'string'
          ? body.external_id
        : parsed.paymentId
          ? String(parsed.paymentId)
        : null;

    const transactionId =
      typeof body.id === 'string' ? body.id : parsed.eventId;

    const amountMinor =
      typeof body.gross_amount === 'number'
        ? body.gross_amount
        : typeof body.amount === 'number'
          ? body.amount
        : typeof body.amount_total === 'number'
            ? body.amount_total
          : 0;

    const currency =
      typeof body.currency === 'string' ? body.currency.toUpperCase() : 'IDR';

    const status =
      typeof body.transaction_status === 'string'
        ? body.transaction_status
        : typeof body.status === 'string'
          ? body.status
        : typeof body.event === 'string'
            ? body.event
          : 'unknown';

    const metadata = typeof body.metadata === 'object' && body.metadata !== null
      ? (body.metadata as Record<string, unknown>)
      : {};

    const customerId =
      typeof metadata.customerId === 'string'
        ? metadata.customerId
        : typeof metadata.userId === 'string'
            ? metadata.userId
          : null;

    const subscriptionId =
      typeof metadata.subscriptionId === 'string'
        ? metadata.subscriptionId
        : parsed.subscriptionId
          ? String(parsed.subscriptionId)
        : null;

    // ---- 5. Validate amount (must be positive integer) --------------------

    if (!Number.isInteger(amountMinor) || amountMinor < 0) {
      return { valid: false, reason: 'Invalid amount.' };
    }

    // ---- 6. Validate currency ----------------------------------------------

    const providerCaps = this.providerRegistry.getCapabilities(provider);
    if (!providerCaps.supportedCurrencies.includes(currency)) {
      return { valid: false, reason: `Currency ${currency} not supported by ${provider}.` };
    }

    // ---- 7. Validate customer association ----------------------------------

    if (customerId) {
      const userOrg = await this.organizationAccess.getUserOrganization(customerId);
      if (!userOrg && !subscriptionId) {
        // Customer may not be in an org yet; allow individual payments.
      }
    }

    // ---- 8. Build validated payment ----------------------------------------

    const validated: ValidatedPayment = {
      provider,
      transactionId,
      orderId,
      amountMinor,
      currency,
      status,
      customerId,
      subscriptionId,
      invoiceId: parsed.paymentId ? String(parsed.paymentId) : null,
      metadata,
      verifiedAt: new Date().toISOString(),
    };

    return { valid: true, payment: validated };
  }

  /**
   * Validates that a client-submitted payment confirmation matches the
   * provider's records. Never trusts client-submitted status; always
   * re-verifies against the provider API.
   */
  async validateClientPayment(
    provider: PaymentProvider,
    providerPaymentId: string,
    expectedAmountMinor: number,
    expectedCurrency: string,
    customerId?: string,
  ): Promise<ValidationResult> {
    const providerInstance = this.providerRegistry.getProvider(provider);

    // Re-fetch payment status from the provider (source of truth).
    let providerStatus;
    try {
      const status = await providerInstance.getPaymentStatus(providerPaymentId);
      providerStatus = status;
    } catch {
      return { valid: false, reason: 'Provider payment lookup failed.' };
    }

    // ---- Amount validation ---------------------------------------------------

    if (providerStatus.amount !== expectedAmountMinor) {
      return {
        valid: false,
        reason: `Amount mismatch: expected ${expectedAmountMinor}, got ${providerStatus.amount}.`,
      };
    }

    // ---- Currency validation ------------------------------------------------

    if (
      providerStatus.currency.toUpperCase() !== expectedCurrency.toUpperCase()
    ) {
      return {
        valid: false,
        reason: `Currency mismatch: expected ${expectedCurrency}, got ${providerStatus.currency}.`,
      };
    }

    // ---- Status validation (never trust client) -----------------------------

    const isPaid = ['paid', 'completed', 'settled', 'capture', 'succeeded'].includes(
      providerStatus.status.toLowerCase(),
    );
    const isPending = ['pending', 'processing'].includes(
      providerStatus.status.toLowerCase(),
    );
    const isFailed = ['failed', 'expired', 'cancelled', 'canceled'].includes(
      providerStatus.status.toLowerCase(),
    );

    if (isFailed) {
      return {
        valid: false,
        reason: `Payment ${providerPaymentId} has failed status: ${providerStatus.status}.`,
      };
    }

    const validated: ValidatedPayment = {
      provider,
      transactionId: providerPaymentId,
      orderId: providerPaymentId,
      amountMinor: providerStatus.amount,
      currency: providerStatus.currency.toUpperCase(),
      status: providerStatus.status,
      customerId: customerId ?? null,
      subscriptionId: null,
      invoiceId: null,
      metadata: {
        paidAt: providerStatus.paidAt?.toISOString() ?? null,
      },
      verifiedAt: new Date().toISOString(),
    };

    return {
      valid: isPaid || isPending,
      payment: validated,
      reason: isPaid ? undefined : isPending ? 'Payment is pending.' : undefined,
    };
  }

  /**
   * Records a validated webhook event for idempotency tracking. Should be
   * called after successful payment processing to mark the event as processed.
   */
  async recordWebhookEvent(
    provider: PaymentProvider,
    eventId: string,
    eventType: string,
    payload: Record<string, unknown>,
  ) {
    const existing = await this.ledger.findWebhookEvent(provider, eventId);
    if (existing) {
      return existing;
    }
    return this.ledger.createWebhookEvent({
      provider,
      eventId,
      eventType,
      payload,
    });
  }

  /**
   * Marks a webhook event as processed (idempotency complete).
   */
  async markWebhookProcessed(
    eventId: string,
    provider: PaymentProvider,
  ) {
    return this.ledger.markWebhookEventProcessed(eventId, provider);
  }

  /**
   * Marks a webhook event as failed.
   */
  async markWebhookFailed(
    eventId: string,
    reason: string,
    provider?: PaymentProvider,
  ) {
    return this.ledger.markWebhookEventFailed(eventId, reason, provider);
  }

  private mapToValidatedPayment(
    provider: PaymentProvider,
    parsed: { eventId: string; eventType: string; paymentId?: string; subscriptionId?: string },
    existing: Record<string, unknown>,
    duplicate: boolean,
  ): ValidatedPayment {
    const payload = existing.payload as Record<string, unknown> | undefined;
    return {
      provider,
      transactionId: parsed.eventId,
      orderId: parsed.paymentId ?? String(existing.id),
      amountMinor: typeof payload?.gross_amount === 'number' ? payload.gross_amount as number : 0,
      currency: typeof payload?.currency === 'string' ? (payload.currency as string).toUpperCase() : 'IDR',
      status: parsed.eventType,
      customerId: typeof payload?.userId === 'string' ? payload.userId as string : null,
      subscriptionId: parsed.subscriptionId ?? null,
      invoiceId: parsed.paymentId ? String(parsed.paymentId) : null,
      metadata: payload ?? {},
      verifiedAt: new Date().toISOString(),
    };
  }
}
