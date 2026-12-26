import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PaymentProviderRegistry } from '../payments/payment-provider-registry.service.js';
import { EntitlementService } from './entitlement.service.js';
import { BillingService } from './billing.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type { MembershipRole } from '../memberships/memberships.service.js';

export type SubscriptionScope = 'individual' | 'organization';

export type CreateSubscriptionRequest = {
  userId: string;
  plan: string;
  currency: string;
  interval: 'month' | 'year';
  areaHectares?: number;
  organizationId?: string;
  provider?: string;
  successUrl?: string;
  cancelUrl?: string;
};

export type SubscriptionResult = {
  subscriptionId: string;
  plan: string;
  status: string;
  checkoutSessionId?: string;
  checkoutUrl?: string;
  provider: string;
  amount: number;
  currency: string;
  interval: string;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
};

@Injectable()
export class GlobalBillingService {
  private readonly logger = new Logger(GlobalBillingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly providerRegistry: PaymentProviderRegistry,
    private readonly entitlementService: EntitlementService,
    private readonly billingService: BillingService,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

  async createSubscription(
    request: CreateSubscriptionRequest,
  ): Promise<SubscriptionResult> {
    const isOrganization = Boolean(request.organizationId);

    if (isOrganization) {
      return this.createOrganizationSubscription(request);
    }

    return this.createIndividualSubscription(request);
  }

  private async createIndividualSubscription(
    request: CreateSubscriptionRequest,
  ): Promise<SubscriptionResult> {
    const provider = this.providerRegistry.routeProvider(
      request.currency,
      undefined,
      'one_time_payment',
      request.provider,
    );

    const quote = await this.billingService.getQuote(
      request.plan as any,
      request.areaHectares,
    );

    const checkoutResult = await provider.createCheckoutSession({
      userId: request.userId,
      plan: request.plan,
      amount: quote.amount,
      currency: request.currency,
      customerEmail: undefined,
      organizationId: undefined,
      successUrl: request.successUrl,
      cancelUrl: request.cancelUrl,
      metadata: {
        userId: request.userId,
        plan: request.plan,
        interval: request.interval,
      },
    });

    const now = new Date();
    const periodEnd =
      request.interval === 'year'
        ? new Date(now.getFullYear() + 1, now.getMonth(), now.getDate())
        : new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());

    const subscription = await this.prisma.subscription.create({
      data: {
        plan: request.plan as any,
        status: 'PENDING',
        amount: quote.amount,
        currency: request.currency,
        interval: request.interval === 'year' ? 'YEARLY' : 'MONTHLY',
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        user: { connect: { id: request.userId } },
      },
    });

    await this.prisma.paymentProviderCustomer.upsert({
      where: {
        provider_providerCustomerId: {
          provider: provider.getProviderName() as any,
          providerCustomerId: checkoutResult.metadata?.userId ?? request.userId,
        },
      },
      create: {
        userId: request.userId,
        provider: provider.getProviderName() as any,
        providerCustomerId: checkoutResult.metadata?.userId ?? request.userId,
      },
      update: {},
    });

    return {
      subscriptionId: subscription.id,
      plan: request.plan,
      status: 'PENDING',
      checkoutSessionId: checkoutResult.sessionId,
      checkoutUrl: checkoutResult.sessionUrl,
      provider: provider.getProviderName(),
      amount: quote.amount,
      currency: request.currency,
      interval: request.interval,
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
    };
  }

  private async createOrganizationSubscription(
    request: CreateSubscriptionRequest,
  ): Promise<SubscriptionResult> {
    if (!request.organizationId) {
      throw new BadRequestException(
        'Organization ID is required for organization subscriptions.',
      );
    }

    await this.organizationAccess.requireRole(
      request.organizationId,
      request.userId,
      ['OWNER', 'ADMIN'],
    );

    const provider = this.providerRegistry.routeProvider(
      request.currency,
      undefined,
      'recurring_payment',
      request.provider,
    );

    const quote = await this.billingService.getQuote(
      request.plan as any,
      request.areaHectares,
    );

    const checkoutResult = await provider.createCheckoutSession({
      userId: request.userId,
      plan: request.plan,
      amount: quote.amount,
      currency: request.currency,
      customerEmail: undefined,
      organizationId: request.organizationId,
      successUrl: request.successUrl,
      cancelUrl: request.cancelUrl,
      metadata: {
        userId: request.userId,
        organizationId: request.organizationId,
        plan: request.plan,
        interval: request.interval,
        areaHectares: String(request.areaHectares ?? 0),
      },
    });

    const now = new Date();
    const periodEnd =
      request.interval === 'year'
        ? new Date(now.getFullYear() + 1, now.getMonth(), now.getDate())
        : new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());

    const subscription = await this.prisma.subscription.create({
      data: {
        plan: request.plan as any,
        status: 'PENDING',
        amount: quote.amount,
        currency: request.currency,
        interval: request.interval === 'year' ? 'YEARLY' : 'MONTHLY',
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        organization: { connect: { id: request.organizationId } },
      },
    });

    return {
      subscriptionId: subscription.id,
      plan: request.plan,
      status: 'PENDING',
      checkoutSessionId: checkoutResult.sessionId,
      checkoutUrl: checkoutResult.sessionUrl,
      provider: provider.getProviderName(),
      amount: quote.amount,
      currency: request.currency,
      interval: request.interval,
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
    };
  }

  async getSubscription(
    userId: string,
    organizationId?: string,
  ) {
    return this.billingService.getSubscription(userId, organizationId);
  }

  async checkEntitlements(
    userId: string,
    organizationId?: string,
  ) {
    return this.entitlementService.checkEntitlements(userId, organizationId);
  }

  async checkEntitlement(
    userId: string,
    key: string,
    organizationId?: string,
  ) {
    return this.entitlementService.checkEntitlement(
      userId,
      key as any,
      organizationId,
    );
  }

  async checkQuota(
    userId: string,
    metric: string,
    quantity: number,
    organizationId?: string,
  ) {
    return this.entitlementService.checkQuota(
      userId,
      metric,
      quantity,
      organizationId,
    );
  }

  async getAvailableProviders(
    currency: string,
    country?: string,
    capability?: string,
  ) {
    const configs = this.providerRegistry.getProviderConfigs();
    return configs
      .filter((c) => c.supportedCurrencies.includes(currency))
      .filter((c) => !country || c.supportedCountries.includes(country))
      .filter((c) => !capability || true) // capability checked at route time
      .map((c) => ({
        provider: c.provider,
        priority: c.priority,
        supportedCurrencies: c.supportedCurrencies,
        supportedCountries: c.supportedCountries,
        requiresActivation: c.requiresActivation,
        isActive: c.isActive,
      }));
  }

  async cancelSubscription(
    subscriptionId: string,
    userId: string,
    organizationId?: string,
    atPeriodEnd: boolean = true,
  ) {
    const subscription = await this.prisma.subscription.findFirst({
      where: {
        id: subscriptionId,
        ...(organizationId ? { organizationId } : { userId }),
      },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found.');
    }

    if (organizationId) {
      await this.organizationAccess.requireRole(
        organizationId,
        userId,
        ['OWNER', 'ADMIN'],
      );
    } else {
      if (subscription.userId !== userId) {
        throw new ForbiddenException('You do not own this subscription.');
      }
    }

    const providerSubscription = await this.prisma.paymentProviderSubscription.findFirst({
      where: { subscriptionId },
    });

    if (providerSubscription) {
      const provider = this.providerRegistry.getProvider(
        providerSubscription.provider,
      );
      await provider.cancelSubscription?.(
        providerSubscription.providerSubscriptionId,
        atPeriodEnd,
      );
    }

    return this.prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: 'CANCELLED',
        cancelAtPeriodEnd: atPeriodEnd,
        ...(atPeriodEnd ? {} : { canceledAt: new Date() }),
      },
    });
  }

  async updateSubscription(
    subscriptionId: string,
    userId: string,
    plan: string,
    organizationId?: string,
  ) {
    const subscription = await this.prisma.subscription.findFirst({
      where: {
        id: subscriptionId,
        ...(organizationId ? { organizationId } : { userId }),
      },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found.');
    }

    if (organizationId) {
      await this.organizationAccess.requireRole(
        organizationId,
        userId,
        ['OWNER', 'ADMIN'],
      );
    } else {
      if (subscription.userId !== userId) {
        throw new ForbiddenException('You do not own this subscription.');
      }
    }

    const providerSubscription = await this.prisma.paymentProviderSubscription.findFirst({
      where: { subscriptionId },
    });

    if (providerSubscription) {
      const provider = this.providerRegistry.getProvider(
        providerSubscription.provider,
      );
      await provider.updateSubscription?.(
        providerSubscription.providerSubscriptionId,
        plan,
      );
    }

    return this.prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        plan: plan as any,
        status: 'ACTIVE',
      },
    });
  }
}
