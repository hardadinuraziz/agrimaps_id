import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  BankProviderInterface,
  BankProviderCapabilities,
} from './bank-provider.interface.js';

export type BankRouterConfig = {
  provider: string;
  capabilities: string[];
  supportedCurrencies: string[];
  supportedCountries: string[];
  sandboxAvailable: boolean;
  requiresContract: boolean;
  consentRequired: boolean;
  readOnlyByDefault: boolean;
  isActive: boolean;
};

@Injectable()
export class BankProviderRegistry {
  private readonly logger = new Logger(BankProviderRegistry.name);
  private providers: Map<string, BankProviderInterface> = new Map();
  private routerConfigs: Map<string, BankRouterConfig> = new Map();

  constructor(@Inject('BANK_PROVIDERS') providers: BankProviderInterface[]) {
    for (const provider of providers) {
      this.register(provider);
    }
  }

  private register(provider: BankProviderInterface): void {
    const name = provider.getProviderName();
    const capabilities = provider.getCapabilities();
    this.providers.set(name, provider);
    this.routerConfigs.set(name, {
      provider: name,
      capabilities: capabilities.capabilities,
      supportedCurrencies: capabilities.supportedCurrencies,
      supportedCountries: capabilities.supportedCountries,
      sandboxAvailable: capabilities.sandboxAvailable,
      requiresContract: capabilities.requiresContract,
      consentRequired: capabilities.consentRequired,
      readOnlyByDefault: capabilities.readOnlyByDefault,
      isActive: true,
    });
    this.logger.log(`Registered bank provider: ${name}`);
  }

  getProvider(name: string): BankProviderInterface {
    const provider = this.providers.get(name);
    if (!provider) {
      throw new NotFoundException(`Bank provider "${name}" not found.`);
    }
    return provider;
  }

  getAllProviders(): BankProviderInterface[] {
    return [...this.providers.values()];
  }

  getCapabilities(name: string): BankProviderCapabilities {
    return this.getProvider(name).getCapabilities();
  }

  getProviderConfigs(): BankRouterConfig[] {
    return [...this.routerConfigs.values()];
  }

  getProviderStatus(name: string): BankRouterConfig {
    const config = this.routerConfigs.get(name);
    if (!config) {
      throw new NotFoundException(`Bank provider "${name}" not found.`);
    }
    return config;
  }
}
