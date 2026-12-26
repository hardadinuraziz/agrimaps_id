import { Module } from '@nestjs/common';
import { BankProviderInterface } from './bank-provider.interface.js';
import { BankProviderRegistry } from './bank-provider-registry.service.js';

@Module({
  providers: [BankProviderRegistry],
  exports: [BankProviderRegistry],
})
export class BankProviderRegistryModule {
  static registerProvider(provider: any) {
    return {
      module: BankProviderRegistryModule,
      providers: [
        {
          provide: BankProviderRegistry,
          useFactory: (providers: BankProviderInterface[]) =>
            new BankProviderRegistry(providers),
          inject: ['BANK_PROVIDERS'],
        },
      ],
      exports: [BankProviderRegistry],
    };
  }
}
