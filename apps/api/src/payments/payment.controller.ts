import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Query,
  Req,
  Res,
  ForbiddenException,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/auth-request.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PaymentAutomationService } from './payment-automation.service.js';
import { BillingPaymentService, BILLING_LIFECYCLE_EVENT_TYPES } from './billing-payment.service.js';
import { PaymentGatewayService } from './payment-gateway.service.js';
import { PaymentLedgerService } from './payment-ledger.service.js';
import { PaymentProviderRegistry } from './payment-provider-registry.service.js';
import { CreateCheckoutSessionDto } from './dto/create-checkout-session.dto.js';
import { CreatePortalSessionDto } from './dto/create-portal-session.dto.js';
import type { PaymentProvider } from './payment.types.js';

@ApiTags('Payments')
@Controller('payments')
export class PaymentController {
  constructor(
    private readonly paymentGatewayService: PaymentGatewayService,
    private readonly paymentAutomationService: PaymentAutomationService,
    private readonly billingPaymentService: BillingPaymentService,
    private readonly paymentLedgerService: PaymentLedgerService,
    private readonly organizationAccess: OrganizationAccessService,
    private readonly providerRegistry: PaymentProviderRegistry,
    private readonly prisma: PrismaService,
  ) {}

  @Get('health')
  @ApiOperation({ summary: 'Payment gateway health check' })
  health() {
    return {
      ok: true,
      provider: process.env.PAYMENT_PROVIDER ?? 'mock',
      stripeEnabled: Boolean(process.env.STRIPE_SECRET_KEY),
    };
  }

  @Get('summary')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Return payment dashboard summary metrics' })
  async summary() {
    const [invoices, transactions, auditTrail] = await Promise.all([
      this.paymentLedgerService.listInvoices(),
      this.paymentLedgerService.listTransactions(),
      this.paymentLedgerService.listAuditEvents(),
    ]);
    const totalRevenue = invoices
      .filter((invoice) => invoice.status === 'paid')
      .reduce((sum, invoice) => sum + invoice.amount, 0);

    return {
      ok: true,
      invoiceCount: invoices.length,
      transactionCount: transactions.length,
      auditCount: auditTrail.length,
      totalRevenue,
      recentEvents: auditTrail.slice(-5),
      activePlans: [...new Set(invoices.map((invoice) => invoice.plan))],
    };
  }

  @Post('checkout')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create a payment checkout session for a subscription plan' })
  @ApiBody({ type: CreateCheckoutSessionDto })
  async createCheckout(
    @Body() dto: CreateCheckoutSessionDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (dto.organizationId) {
      await this.organizationAccess.requireRole(
        dto.organizationId,
        request.user.sub,
        ['OWNER'],
      );
    }
    return this.paymentGatewayService.createCheckoutSession({
      userId: request.user.sub,
      plan: dto.plan,
      organizationId: dto.organizationId,
      areaHectares: dto.areaHectares,
      customerEmail: request.user.email,
    });
  }

  @Post('portal')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create a payment portal session for a customer' })
  @ApiBody({ type: CreatePortalSessionDto })
  async createPortal(
    @Body() dto: CreatePortalSessionDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.paymentGatewayService.createCustomerPortal({
      userId: request.user.sub,
      returnUrl: dto.returnUrl,
    });
  }

  @Post('billing/period-invoice')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create (idempotently) an OPEN invoice for the current subscription period' })
  async createPeriodInvoice(
    @Body() body: { subscriptionId: string },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.billingPaymentService.createPeriodInvoice(
      body.subscriptionId,
      request.user.sub,
    );
  }

  @Post('billing/proration-invoice')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create an OPEN invoice for a positive-proration plan change' })
  async createProrationInvoice(
    @Body() body: { planChangeId: string },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.billingPaymentService.createProrationInvoice(
      body.planChangeId,
      request.user.sub,
    );
  }

  @Post('billing/add-on-invoice')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create an OPEN invoice for a purchased add-on' })
  async createAddOnInvoice(
    @Body() body: { subscriptionAddOnId: string },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.billingPaymentService.createAddOnInvoice(
      body.subscriptionAddOnId,
      request.user.sub,
    );
  }

  @Get('billing/dunning/:subscriptionId')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Inspect the dunning state of a subscription' })
  getDunningStatus(
    @Param('subscriptionId') subscriptionId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.billingPaymentService.getDunningStatus(
      subscriptionId,
      request.user.sub,
    );
  }

  @Post('billing/evaluate-dunning')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Expire a suspended subscription whose grace period has elapsed' })
  evaluateDunning(
    @Body() body: { subscriptionId: string },
    @Req() request: AuthenticatedRequest,
  ) {
    return this.billingPaymentService.evaluateDunning(
      body.subscriptionId,
      request.user.sub,
    );
  }

  @Post('billing/evaluate-dunning-all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Batch-expire all suspended subscriptions whose grace period has elapsed',
  })
  evaluateAllDunning() {
    return this.billingPaymentService.evaluateAllDunning();
  }

  @Get('billing/overview')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Aggregated billing health metrics for administrators' })
  getBillingOverview() {
    return this.billingPaymentService.getBillingOverview();
  }

  @Get('billing/my-invoices')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List the authenticated user\'s (or organization\'s) invoices' })
  async listMyInvoices(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
  ) {
    if (organizationId) {
      await this.organizationAccess.requireRole(
        organizationId,
        request.user.sub,
        ['OWNER', 'ADMIN'],
      );
    }
    return this.billingPaymentService.listInvoicesForUser(
      request.user.sub,
      organizationId,
    );
  }

  @Get('providers')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List configured payment providers and their capabilities' })
  listProviders() {
    return this.providerRegistry.getProviderConfigs();
  }

  @Get('invoices')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List payment invoices for monitoring and reconciliation' })
  async listInvoices(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    if (organizationId) {
      await this.organizationAccess.requireRole(
        organizationId,
        request.user.sub,
        ['OWNER', 'ADMIN'],
      );
    } else if (request.user.role !== 'ADMIN') {
      throw new ForbiddenException('Global admin access required.');
    }
    const [invoices, total] = await Promise.all([
      this.paymentLedgerService.listInvoices({
        skip: skip ? parseInt(skip, 10) : undefined,
        take: take ? parseInt(take, 10) : undefined,
        organizationId,
      }),
      this.paymentLedgerService.countInvoices({ organizationId }),
    ]);
    return {
      data: invoices,
      total,
      skip: skip ? parseInt(skip, 10) : 0,
      take: take ? parseInt(take, 10) : 50,
      organizationId,
    };
  }

  @Get('transactions')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List payment transactions for monitoring and reconciliation' })
  async listTransactions(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    if (organizationId) {
      await this.organizationAccess.requireRole(
        organizationId,
        request.user.sub,
        ['OWNER', 'ADMIN'],
      );
    } else if (request.user.role !== 'ADMIN') {
      throw new ForbiddenException('Global admin access required.');
    }
    const [transactions, total] = await Promise.all([
      this.paymentLedgerService.listTransactions({
        skip: skip ? parseInt(skip, 10) : undefined,
        take: take ? parseInt(take, 10) : undefined,
        organizationId,
      }),
      this.paymentLedgerService.countTransactions({ organizationId }),
    ]);
    return {
      data: transactions,
      total,
      skip: skip ? parseInt(skip, 10) : 0,
      take: take ? parseInt(take, 10) : 50,
      organizationId,
    };
  }

  @Get('audit-log')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'View payment webhook audit trail for compliance review' })
  async listAuditLog(
    @Req() request: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    if (organizationId) {
      await this.organizationAccess.requireRole(
        organizationId,
        request.user.sub,
        ['OWNER', 'ADMIN'],
      );
    } else if (request.user.role !== 'ADMIN') {
      throw new ForbiddenException('Global admin access required.');
    }
    const [events, total] = await Promise.all([
      this.paymentLedgerService.listAuditEvents({
        skip: skip ? parseInt(skip, 10) : undefined,
        take: take ? parseInt(take, 10) : undefined,
        organizationId,
      }),
      this.paymentLedgerService.countAuditEvents({ organizationId }),
    ]);
    return {
      data: events,
      total,
      skip: skip ? parseInt(skip, 10) : 0,
      take: take ? parseInt(take, 10) : 50,
      organizationId,
    };
  }

  private resolveProvider(req: any): PaymentProvider | undefined {
    const headers = req.headers ?? {};
    const explicit = headers['x-payment-provider'] as string | undefined;
    if (explicit) {
      return explicit as PaymentProvider;
    }
    if (headers['stripe-signature']) {
      return 'stripe';
    }
    if (headers['x-callback-token']) {
      return 'xendit';
    }
    if (headers['x-signature']) {
      return 'midtrans';
    }
    if (headers['x-crypto-signature']) {
      return 'crypto';
    }
    return undefined;
  }

  private resolveSignature(req: any, provider: PaymentProvider): string | undefined {
    const headers = req.headers ?? {};
    switch (provider) {
      case 'stripe':
        return Array.isArray(headers['stripe-signature'])
          ? headers['stripe-signature'][0]
          : headers['stripe-signature'];
      case 'xendit':
        return Array.isArray(headers['x-callback-token'])
          ? headers['x-callback-token'][0]
          : headers['x-callback-token'];
      case 'midtrans':
        return Array.isArray(headers['x-signature'])
          ? headers['x-signature'][0]
          : headers['x-signature'];
      case 'crypto':
        return Array.isArray(headers['x-crypto-signature'])
          ? headers['x-crypto-signature'][0]
          : headers['x-crypto-signature'];
      default:
        return undefined;
    }
  }

  @Post('webhook')
  @Header('X-Processed-By', 'agrimap-ai')
  @ApiOperation({ summary: 'Handle Stripe or provider webhook events' })
  async handleWebhook(@Req() req: any, @Res() response: any) {
    const rawBody = req.body;
    const bodyText = Buffer.isBuffer(rawBody)
      ? rawBody.toString('utf8')
      : typeof rawBody === 'string'
        ? rawBody
        : JSON.stringify(rawBody ?? {});
    const provider = this.resolveProvider(req) || 'stripe';
    const signature = this.resolveSignature(req, provider);

    const signingSecret = provider === 'stripe'
      ? process.env.STRIPE_WEBHOOK_SECRET ?? ''
      : provider === 'midtrans'
        ? process.env.MIDTRANS_SERVER_KEY ?? ''
      : provider === 'xendit'
        ? process.env.XENDIT_SECRET_KEY ?? ''
      : provider === 'crypto'
        ? process.env.CRYPTO_WEBHOOK_SECRET ?? ''
        : '';

    if (
      !(await this.providerRegistry.verifyWebhook(provider, bodyText, signature, signingSecret))
    ) {
      throw new UnauthorizedException(`Invalid ${provider} signature`);
    }

    const event = Buffer.isBuffer(rawBody)
      ? JSON.parse(bodyText)
      : typeof rawBody === 'string'
        ? JSON.parse(rawBody)
        : rawBody ?? {};

    const eventId = typeof event.id === 'string' ? event.id : undefined;

    // Midtrans notifications are flat (not nested under data.object like Stripe)
    const eventData =
      provider === 'midtrans' ? event : (event.data as { object?: Record<string, unknown> } | undefined)?.object ?? event;

    // Midtrans notifications use transaction_time or order_id as eventId
    const midtransEventId =
      provider === 'midtrans'
        ? (typeof event.transaction_time === 'string'
          ? event.transaction_time
          : typeof event.order_id === 'string'
            ? event.order_id
            : undefined)
        : eventId;

    const userId =
      provider === 'midtrans'
        ? (event.metadata?.userId as string | undefined ??
            eventData?.metadata?.userId ??
            'unknown')
        : event?.data?.object?.metadata?.userId ?? 'unknown';
    const plan =
      provider === 'midtrans'
        ? (event.metadata?.plan as string | undefined ??
            eventData?.metadata?.plan ??
            'PRO')
        : event?.data?.object?.metadata?.plan ?? 'PRO';

    if (midtransEventId) {
      const existing = await this.paymentLedgerService.findWebhookEvent(
        provider,
        midtransEventId,
      );
      if (existing && (existing as any).processed) {
        response.status(200).json({
          ok: true,
          processed: false,
          message: 'Duplicate webhook event, already processed.',
          userId,
          plan,
          duplicate: true,
        });
        return;
      }

      await this.paymentLedgerService.createWebhookEvent({
        provider,
        eventId: midtransEventId,
        eventType:
          provider === 'midtrans'
            ? String(event.transaction_status ?? 'unknown')
            : event?.type ?? 'unknown',
        payload: event ?? {},
      });
    }

    const auditLog = await this.paymentLedgerService.recordAuditEvent({
      provider,
      eventType:
        provider === 'midtrans'
          ? String(event.transaction_status ?? 'unknown')
          : event?.type ?? 'unknown',
      userId,
      status: 'received',
      payload: event ?? {},
    });

    let success: { accepted: boolean; reason?: string; duplicate?: boolean };

    if (provider === 'midtrans') {
      const midtransProvider = this.providerRegistry.getProvider('midtrans');
      const validation = midtransProvider.validateNotification
        ? midtransProvider.validateNotification(event)
        : { valid: false, reason: 'Midtrans notification validation not supported.' };
      if (!validation.valid) {
        await this.paymentLedgerService.markWebhookEventFailed(
          midtransEventId ?? 'unknown',
          validation.reason ?? 'Invalid notification',
        );
        response.status(200).json({
          ok: false,
          processed: false,
          message: validation.reason ?? 'Invalid Midtrans notification.',
          userId,
          plan,
          duplicate: false,
          auditId: auditLog.id,
        });
        return;
      }

      success = await this.paymentAutomationService.processMidtransNotification(
        {
          orderId: validation.orderId!,
          statusCode: validation.statusCode!,
          transactionStatus: validation.transactionStatus!,
          fraudStatus: validation.fraudStatus,
          grossAmount: validation.grossAmount!,
          currency: validation.currency,
          metadata: event.metadata as Record<string, unknown> | undefined,
        },
        midtransEventId ?? 'unknown',
      );
    } else if (provider === 'crypto') {
      const cryptoProvider = this.providerRegistry.getProvider('crypto');
      const parsed = await cryptoProvider.parseWebhookEvent(
        bodyText,
        req.headers as Record<string, string | string[] | undefined>,
      );
      if (!parsed.eventId) {
        response.status(200).json({
          ok: false,
          processed: false,
          message: 'Invalid crypto webhook event: missing event ID.',
          userId,
          plan,
          duplicate: false,
          auditId: auditLog.id,
        });
        return;
      }

      const existing = await this.paymentLedgerService.findWebhookEvent('crypto', parsed.eventId);
      if (existing && (existing as any).processed) {
        response.status(200).json({
          ok: true,
          processed: false,
          message: 'Duplicate crypto webhook event, already processed.',
          userId,
          plan,
          duplicate: true,
        });
        return;
      }

      // Update crypto payment status based on webhook
      if (parsed.paymentId) {
        await this.prisma.cryptoPayment.update({
          where: { id: parsed.paymentId },
          data: {
            status: parsed.eventType === 'confirmed' || parsed.eventType === 'completed'
              ? 'completed'
              : 'pending',
            paidAt: parsed.eventType === 'confirmed' || parsed.eventType === 'completed'
              ? new Date()
              : undefined,
          },
        });
      }

      success = {
        accepted: true,
        reason: 'Crypto payment webhook processed.',
      };
    } else {
      const eventType = typeof event?.type === 'string' ? event.type : '';
      if (BILLING_LIFECYCLE_EVENT_TYPES.has(eventType)) {
        const eventData =
          (event?.data as { object?: Record<string, unknown> } | undefined)?.object ??
          event ??
          {};
        const metadata =
          (eventData.metadata as Record<string, unknown> | undefined) ?? {};
        success = await this.billingPaymentService.handleBillingWebhook({
          provider,
          eventId: eventId ?? `${provider}_${eventType}_${Date.now()}`,
          type: eventType,
          subscriptionId:
            (metadata.subscriptionId as string | undefined) ??
            (eventData.subscription as string | undefined),
          providerPaymentId:
            (eventData.payment_intent as string | undefined) ??
            (eventData.id as string | undefined) ??
            eventId,
          amountMinor:
            typeof eventData.amount_paid === 'number'
              ? eventData.amount_paid
              : typeof eventData.amount === 'number'
                ? eventData.amount
                : undefined,
          currency:
            typeof eventData.currency === 'string'
              ? eventData.currency.toUpperCase()
              : undefined,
          invoiceId: eventData.id as string | undefined,
          metadata,
        });
      } else {
        success = await this.paymentAutomationService.processSuccessfulPayment(
          event,
          eventId,
        );
      }
    }

    if (midtransEventId && success.accepted) {
      await this.paymentLedgerService.markWebhookEventProcessed(
        midtransEventId,
        provider,
      );
    }

    response.status(200).json({
      ok: true,
      processed: success.accepted,
      message: success.accepted ? 'Payment processed successfully' : success.reason,
      userId,
      plan,
      duplicate: 'duplicate' in success ? success.duplicate : false,
      auditId: auditLog.id,
    });
  }
}
