import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  PaymentProviderInterface,
  ProviderCapabilitiesDeclaration,
  CheckoutSessionRequest,
  CheckoutSessionResult,
  WebhookEventResult,
} from './payment-provider.interface.js';
import { StripeProvider } from './providers/stripe.provider.js';
import { MidtransProvider } from './providers/midtrans.provider.js';
import { XenditProvider } from './providers/xendit.provider.js';
import { CryptoProvider } from './providers/crypto.provider.js';

export type ProviderRouterConfig = {
  provider: string;
  priority: number;
  supportedCurrencies: string[];
  supportedCountries: string[];
  requiresActivation: boolean;
  isActive: boolean;
};

@Injectable()
export class PaymentProviderRegistry {
  private readonly logger = new Logger(PaymentProviderRegistry.name);
  private providers: Map<string, PaymentProviderInterface> = new Map();
  private routerConfigs: Map<string, ProviderRouterConfig> = new Map();

  constructor(
    private readonly stripe: StripeProvider,
    private readonly midtrans: MidtransProvider,
    private readonly xendit: XenditProvider,
    private readonly crypto: CryptoProvider,
    private readonly prisma: PrismaService,
  ) {
    this.register(this.stripe);
    this.register(this.midtrans);
    this.register(this.xendit);
    this.register(this.crypto);
  }

  private register(provider: PaymentProviderInterface): void {
    const name = provider.getProviderName();
    const capabilities = provider.getCapabilities();
    this.providers.set(name, provider);
    this.routerConfigs.set(name, {
      provider: name,
      priority: this.defaultPriority(name),
      supportedCurrencies: capabilities.supportedCurrencies,
      supportedCountries: capabilities.supportedCountries,
      requiresActivation: capabilities.requiresMerchantActivation,
      isActive: true,
    });
    this.logger.log(`Registered payment provider: ${name}`);
  }

  private defaultPriority(name: string): number {
    switch (name) {
      case 'midtrans': return 10;
      case 'xendit': return 20;
      case 'stripe': return 30;
      case 'crypto': return 5;
      default: return 100;
    }
  }

  getProvider(name: string): PaymentProviderInterface {
    const provider = this.providers.get(name);
    if (!provider) {
      throw new NotFoundException(`Payment provider "${name}" not found.`);
    }
    return provider;
  }

  getAllProviders(): PaymentProviderInterface[] {
    return [...this.providers.values()];
  }

  getCapabilities(name: string): ProviderCapabilitiesDeclaration {
    return this.getProvider(name).getCapabilities();
  }

  routeProvider(
    currency: string,
    country?: string,
    requiredCapability?: string,
    preferredProvider?: string,
  ): PaymentProviderInterface {
    if (preferredProvider) {
      const provider = this.providers.get(preferredProvider);
      if (!provider) {
        throw new NotFoundException(
          `Preferred payment provider "${preferredProvider}" not found.`,
        );
      }
      const caps = this.routerConfigs.get(preferredProvider);
      if (!caps || !caps.isActive) {
        throw new BadRequestException(
          `Preferred payment provider "${preferredProvider}" is not active.`,
        );
      }
      if (!caps.supportedCurrencies.includes(currency)) {
        throw new BadRequestException(
          `Provider "${preferredProvider}" does not support currency "${currency}".`,
        );
      }
      if (country && !caps.supportedCountries.includes(country)) {
        throw new BadRequestException(
          `Provider "${preferredProvider}" does not support country "${country}".`,
        );
      }
      if (
        requiredCapability &&
        !provider.getCapabilities().capabilities.includes(
          requiredCapability as any,
        )
      ) {
        throw new BadRequestException(
          `Provider "${preferredProvider}" does not support capability "${requiredCapability}".`,
        );
      }
      return provider;
    }

    const candidates = [...this.routerConfigs.entries()]
      .filter(([_, config]) => config.isActive)
      .filter(([_, config]) => config.supportedCurrencies.includes(currency))
      .filter(([_, config]) => !country || config.supportedCountries.includes(country));

    if (requiredCapability) {
      const filtered: [string, ProviderRouterConfig][] = [];
      for (const [name, config] of candidates) {
        const provider = this.providers.get(name);
        if (
          provider &&
          provider.getCapabilities().capabilities.includes(
            requiredCapability as any,
          )
        ) {
          filtered.push([name, config]);
        }
      }
      candidates.length = 0;
      candidates.push(...filtered);
    }

    if (candidates.length === 0) {
      throw new BadRequestException(
        `No payment provider supports currency "${currency}"${
          country ? ` in country "${country}"` : ''
        }${requiredCapability ? ` with capability "${requiredCapability}"` : ''}.`,
      );
    }

    candidates.sort(([, a], [, b]) => a.priority - b.priority);

    const provider = this.providers.get(candidates[0][0]);
    if (!provider) {
      throw new NotFoundException(
        `Selected payment provider not found.`,
      );
    }

    return provider;
  }

  async createCheckoutSession(
    request: CheckoutSessionRequest,
  ): Promise<CheckoutSessionResult & { provider: string }> {
    const provider = this.routeProvider(
      request.currency,
      undefined,
      'one_time_payment',
    );
    const result = await provider.createCheckoutSession(request);
    return { ...result, provider: provider.getProviderName() };
  }

  async verifyWebhook(
    providerName: string,
    payload: string | Buffer,
    signature: string | undefined,
    secret: string,
  ): Promise<boolean> {
    const provider = this.getProvider(providerName);
    return provider.verifyWebhookSignature(payload, signature, secret);
  }

  async parseWebhookEvent(
    providerName: string,
    payload: string | Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): Promise<WebhookEventResult> {
    const provider = this.getProvider(providerName);
    return provider.parseWebhookEvent(payload, headers);
  }

  getProviderConfigs(): ProviderRouterConfig[] {
    return [...this.routerConfigs.values()];
  }
}
